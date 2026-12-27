'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const business = require('../../main/assets/business.js');

test('preserves hocinDB collections and adds missing offline business records', () => {
    const legacy = { repairs: [{ id: 1, customer: 'ليلى' }], stock: [{ id: 2, qty: 3 }], sales: [] };
    const db = business.normalizeDatabase(legacy);
    assert.equal(db.repairs[0].customer, 'ليلى');
    assert.equal(db.stock[0].qty, 3);
    for (const key of ['customers', 'suppliers', 'purchases', 'payments', 'expenses', 'cashEntries']) {
        assert.deepEqual(db[key], []);
    }
});

test('keeps completed repair and sales profit separate from expenses', () => {
    const db = business.normalizeDatabase({
        repairs: [{ id: 1, price: 2500, status: 'تم التصليح', completionDate: '2026-03-02' }],
        sales: [{ price: 800, buy: 500, qty: 2, date: '2026-03-02' }],
        expenses: [{ amount: 100, date: '2026-03-02' }]
    });
    assert.deepEqual(business.profitSummary(db, '2026-03-01', '2026-03-31'), {
        repairRevenue: 2500, sparePartCost: 0, repairProfit: 2500,
        salesRevenue: 1600, salesCost: 1000, salesProfit: 600,
        expenses: 100, totalProfit: 3100
    });
    assert.equal(business.profitSummary(db, '2026-04-01', '2026-04-30').totalProfit, 0);
});

test('backup merge retains local entries and does not duplicate matching IDs', () => {
    const merged = business.mergeDatabase(
        { repairs: [{ id: 4, customer: 'محلي' }], stock: [], sales: [] },
        { repairs: [{ id: 4, customer: 'نسخة قديمة' }, { id: 5, customer: 'جديد' }], stock: [], sales: [] }
    );
    assert.deepEqual(merged.repairs.map((repair) => repair.customer), ['محلي', 'جديد']);
});

test('backup merge retains legacy repairs without IDs from both local and imported databases', () => {
    const merged = business.mergeDatabase(
        { repairs: [{ receiptNo: 'OLD-LOCAL', customer: 'محلي', price: 500 }], stock: [], sales: [] },
        { repairs: [{ receiptNo: 'OLD-IMPORT', customer: 'مستورد', price: 700 }], stock: [], sales: [] }
    );
    assert.deepEqual(merged.repairs.map((repair) => repair.receiptNo), ['OLD-LOCAL', 'OLD-IMPORT']);
    assert.notEqual(merged.repairs[0].id, merged.repairs[1].id);
});

test('portable backup restores all collections and settings while retaining device-only records', () => {
    const original = business.normalizeDatabase({
        repairs: [{ id: 8, receiptNo: 'REP-00008', customer: 'ليلى', fee: 3500, advance: 500,
            parts: [{ stockId: 1, name: 'Screen', qty: 1, unitCost: 1750, unitPrice: 0 }] }],
        stock: [{ id: 1, name: 'Screen', qty: 2, buy: 1750, sell: 3000 }],
        sales: [{ id: 9, name: 'Case', qty: 1, price: 600, buy: 300 }],
        customers: [{ id: 3, name: 'ليلى', phone: '0551000000' }],
        suppliers: [{ id: 4, name: 'Supplier' }],
        purchases: [{ id: 5, total: 1000, paid: 500 }],
        payments: [{ id: 6, amount: 20 }],
        expenses: [{ id: 7, amount: 50 }],
        cashEntries: [{ id: 10, type: 'in', amount: 60 }]
    });
    const prefs = business.normalizeSettings({
        language: 'en', receiptPrinter: '00:11:22:33:44:55', labelProtocol: 'zpl'
    });
    const portable = business.createBackup(original, prefs);
    const restored = business.restoreBackup(
        { repairs: [], stock: [], sales: [], customers: [{ id: 99, name: 'Local only' }] },
        business.normalizeSettings({ language: 'ar' }),
        JSON.parse(JSON.stringify(portable))
    );
    for (const collection of business.COLLECTIONS) {
        assert.ok(restored.db[collection].some((item) => item.id === original[collection][0].id), collection);
    }
    assert.ok(restored.db.customers.some((customer) => customer.id === 99));
    assert.equal(restored.db.repairs[0].parts[0].stockId, 1);
    assert.equal(restored.settings.language, 'en');
    assert.equal(restored.settings.receiptPrinter, '00:11:22:33:44:55');
    assert.equal(restored.settings.labelProtocol, 'zpl');
});

test('portable restore remains compatible with the legacy database-only JSON format', () => {
    const restored = business.restoreBackup(
        { repairs: [], stock: [], sales: [] },
        { language: 'en' },
        { repairs: [{ id: 11, customer: 'قديمة' }], stock: [], sales: [] }
    );
    assert.equal(restored.db.repairs[0].customer, 'قديمة');
    assert.equal(restored.settings.language, 'en');
});

test('portable restore rejects malformed JSON instead of replacing existing data with empty collections', () => {
    assert.throws(() => business.restoreBackup(
        { repairs: [{ id: 1 }], stock: [], sales: [] },
        {},
        { arbitrary: 'data' }
    ), /missing required legacy collections/);
});

test('repair receipt keeps Arabic customer and issue text as raster input', () => {
    const rows = business.repairReceiptRows({
        receiptNo: 'REP-00007', customer: 'محمد بن أحمد', phone: '0550000000',
        device: 'هاتف عربي', deviceCode: 'IMEI-123', fault: 'تغيير الشاشة',
        inDate: '2026-03-02', outDate: '2026-03-04', price: 2500, fee: 2500, advance: 500,
        parts: [{ name: 'شاشة', price: 1000 }]
    }, 'دج');
    assert.ok(rows.some((row) => row.text.includes('محمد بن أحمد')));
    assert.ok(rows.some((row) => row.text.includes('تغيير الشاشة')));
    assert.ok(rows.some((row) => row.text.includes('2026-03-04')));
    assert.ok(rows.some((row) => row.text.includes('REP-00007')));
    assert.ok(rows.some((row) => row.text.includes('IMEI-123')));
    assert.ok(rows.some((row) => row.text.includes('1 000') || row.text.includes('1 000') || row.text.includes('1 000')));
    assert.ok(rows.some((row) => row.text.includes('2 500') || row.text.includes('2 500') || row.text.includes('2 500')));
});

test('repair fee, advance, and spare-part prices produce a non-negative remaining balance', () => {
    const total = business.repairTotals({
        fee: 2500, advance: 1000,
        parts: [{ name: 'Screen', price: 1200 }, { name: 'Adhesive', price: 300 }]
    });
    assert.deepEqual(total, {
        fee: 2500, advance: 1000, partsTotal: 1500, partsCost: 0,
        total: 4000, repairProfit: 4000, remaining: 3000
    });
    assert.equal(business.repairTotals({ fee: 100, advance: 200, parts: [] }).remaining, 0);
});

test('repair revenue less linked part cost produces the correct net repair profit', () => {
    const repair = business.normalizeDatabase({
        repairs: [{
            id: 14, fee: 0, price: 3500, advance: 1000,
            status: 'تم التصليح', completionDate: '2026-04-01',
            parts: [{ stockId: 5, name: 'Screen', qty: 1, unitCost: 1750, unitPrice: 3500 }]
        }], stock: [], sales: []
    }).repairs[0];
    assert.equal(business.repairTotals(repair).total, 3500);
    assert.equal(business.repairTotals(repair).partsCost, 1750);
    assert.equal(business.repairTotals(repair).repairProfit, 1750);
    const summary = business.profitSummary({ repairs: [repair], sales: [], expenses: [] });
    assert.equal(summary.repairRevenue, 3500);
    assert.equal(summary.sparePartCost, 1750);
    assert.equal(summary.repairProfit, 1750);
    assert.equal(summary.totalProfit, 1750);
});

test('the recorded repair price is the complete customer charge, not labor plus parts', () => {
    const totals = business.repairTotals({
        price: 3500, fee: 3500, advance: 500,
        parts: [{ name: 'Screen', qty: 1, unitPrice: 3000, unitCost: 1750 }]
    });
    assert.equal(totals.total, 3500);
    assert.equal(totals.partsCost, 1750);
    assert.equal(totals.repairProfit, 1750);
    assert.equal(totals.remaining, 3000);
});

test('pending repairs retain financial data but are excluded from realized reports', () => {
    const db = business.normalizeDatabase({
        repairs: [
            { id: 1, status: 'قيد الانتظار', inDate: '2026-03-01', price: 3500, advance: 500,
                parts: [{ name: 'Screen', qty: 1, unitCost: 1750 }] },
            { id: 2, status: 'قيد التصليح', inDate: '2026-03-02', price: 2000,
                parts: [{ name: 'Battery', qty: 1, unitCost: 600 }] }
        ], stock: [], sales: [], expenses: []
    });
    const totals = business.profitSummary(db, '2026-03-01', '2026-03-31');
    assert.equal(business.repairTotals(db.repairs[0]).total, 3500);
    assert.equal(business.repairTotals(db.repairs[0]).partsCost, 1750);
    assert.equal(totals.repairRevenue, 0);
    assert.equal(totals.sparePartCost, 0);
    assert.equal(totals.repairProfit, 0);
});

test('inventory use stores purchase-cost snapshots that survive later stock price changes', () => {
    const db = business.normalizeDatabase({
        repairs: [{ id: 4, status: 'تم التصليح', completionDate: '2026-03-10',
            price: 3500, parts: [{ stockId: 7, name: 'Screen', qty: 1, unitCost: 1750 }] }],
        stock: [{ id: 7, name: 'Screen', qty: 3, buy: 1750 }], sales: [], expenses: []
    });
    business.consumeInventoryParts(db.stock, db.repairs[0].parts);
    db.stock[0].buy = 2700;
    assert.equal(db.stock[0].qty, 2);
    assert.equal(business.repairTotals(db.repairs[0]).partsCost, 1750);
    assert.equal(business.profitSummary(db).repairProfit, 1750);
});

test('completion records status and date once; reopening a repair has no financial side effects', () => {
    const db = business.normalizeDatabase({
        repairs: [{ id: 12, status: 'قيد الانتظار', inDate: '2026-05-01', price: 3500,
            advance: 1000, parts: [{ name: 'Screen', qty: 1, unitCost: 1750 }] }],
        stock: [], sales: [], expenses: []
    });
    const repair = business.findRepair(db, 12);
    assert.equal(business.completeRepair(repair, '2026-05-03'), true);
    assert.equal(repair.status, 'تم التصليح');
    assert.equal(repair.completionDate, '2026-05-03');
    assert.equal(business.completeRepair(repair, '2026-05-04'), false);
    const first = business.profitSummary(db, '2026-05-01', '2026-05-31');
    business.findRepair(db, 12);
    business.findRepair(db, 12);
    const second = business.profitSummary(db, '2026-05-01', '2026-05-31');
    assert.deepEqual(second, first);
    assert.equal(second.repairRevenue, 3500);
    assert.equal(second.sparePartCost, 1750);
    assert.equal(second.repairProfit, 1750);
});

test('monthly report period includes completed repair by completion date and required capital costs', () => {
    const db = business.normalizeDatabase({
        repairs: [
            { id: 1, status: 'تم التصليح', inDate: '2026-02-28', completionDate: '2026-03-01',
                price: 3500, advance: 2000, parts: [{ name: 'Screen', qty: 1, unitCost: 1750 }] },
            { id: 2, status: 'قيد التصليح', inDate: '2026-03-01', price: 900,
                parts: [{ name: 'Battery', qty: 1, unitCost: 200 }] }
        ], stock: [], sales: [], expenses: []
    });
    const range = business.periodBounds('month', '2026-03');
    const report = business.profitSummary(db, range.from, range.to);
    assert.deepEqual(range, { from: '2026-03-01', to: '2026-03-31' });
    assert.equal(report.repairRevenue, 3500);
    assert.equal(report.sparePartCost, 1750);
    assert.equal(report.repairProfit, 1750);
});

test('yearly reports aggregate completed repairs across months, excluding pending repairs', () => {
    const db = business.normalizeDatabase({
        repairs: [
            { id: 1, status: 'تم التصليح', completionDate: '2026-01-15', price: 3500,
                parts: [{ name: 'Screen', qty: 1, unitCost: 1750 }] },
            { id: 2, status: 'تم التسليم', deliveredDate: '2026-12-20', price: 1200,
                parts: [{ name: 'Battery', qty: 1, unitCost: 300 }] },
            { id: 3, status: 'قيد الانتظار', inDate: '2026-12-21', price: 900,
                parts: [{ name: 'Case', qty: 1, unitCost: 100 }] }
        ], stock: [], sales: [
            { date: '2026-02-01', price: 500, buy: 200, qty: 2 },
            { date: '2025-12-31', price: 900, buy: 500, qty: 1 }
        ], expenses: []
    });
    const range = business.periodBounds('year', '2026');
    const report = business.profitSummary(db, range.from, range.to);
    assert.deepEqual(range, { from: '2026-01-01', to: '2026-12-31' });
    assert.equal(report.repairRevenue, 4700);
    assert.equal(report.sparePartCost, 2050);
    assert.equal(report.repairProfit, 2650);
    assert.equal(report.salesRevenue, 1000);
    assert.equal(report.salesCost, 400);
    assert.equal(report.salesProfit, 600);
    assert.equal(report.totalProfit, 3250);
});

test('sales revenue, capital cost, and profit stay separate from repair totals', () => {
    const db = business.normalizeDatabase({
        repairs: [{ id: 1, status: 'تم التصليح', completionDate: '2026-06-02',
            price: 3500, parts: [{ name: 'Screen', qty: 1, unitCost: 1750 }] }],
        sales: [{ date: '2026-06-02', price: 900, buy: 400, qty: 2 }],
        stock: [], expenses: []
    });
    const report = business.profitSummary(db, '2026-06-01', '2026-06-30');
    assert.equal(report.repairProfit, 1750);
    assert.equal(report.sparePartCost, 1750);
    assert.equal(report.salesRevenue, 1800);
    assert.equal(report.salesCost, 800);
    assert.equal(report.salesProfit, 1000);
    assert.equal(report.totalProfit, 2750);
});

test('repair part use deducts linked inventory quantities and cancellation restores them', () => {
    const stock = [
        { id: 1, name: 'Screen', qty: 4 },
        { id: 2, name: 'Battery', qty: 1 }
    ];
    const parts = [{ stockId: 1, qty: 2 }, { stockId: 1, qty: 1 }];
    business.consumeInventoryParts(stock, parts);
    assert.equal(stock[0].qty, 1);
    business.restoreInventoryParts(stock, parts);
    assert.equal(stock[0].qty, 4);
    assert.throws(() => business.consumeInventoryParts(stock, [
        { stockId: 2, qty: 2 }, { stockId: 1, qty: 5 }
    ]), RangeError);
    assert.equal(stock[0].qty, 4);
    assert.equal(stock[1].qty, 1);
});

test('repair advance is not added to repair revenue a second time in period reports', () => {
    const summary = business.profitSummary({
        repairs: [{ id: 1, inDate: '2026-04-04', completionDate: '2026-04-05',
            status: 'تم التصليح', fee: 3500, price: 3500, advance: 2000, parts: [] }],
        sales: [], expenses: []
    }, '2026-04-01', '2026-04-30');
    assert.equal(summary.repairRevenue, 3500);
    assert.equal(summary.repairProfit, 3500);
    assert.equal(summary.totalProfit, 3500);
});

test('repair advances and customer payments reduce the repair debt balance', () => {
    const db = business.normalizeDatabase({
        repairs: [{ id: 8, customerId: 7, fee: 1000, advance: 250, parts: [{ name: 'Part', price: 500 }] }],
        sales: [], purchases: [], payments: [{ partyType: 'customer', partyId: 7, amount: 300 }]
    });
    assert.equal(business.partyBalance(db, 'customer', 7), 950);
});

test('legacy repairs receive new charge fields without changing their IDs or prices', () => {
    const db = business.normalizeDatabase({
        repairs: [{ id: 33, customer: 'ليلى', price: 1200 }], stock: [], sales: []
    });
    assert.equal(db.repairs[0].id, 33);
    assert.equal(db.repairs[0].price, 1200);
    assert.equal(db.repairs[0].fee, 1200);
    assert.equal(db.repairs[0].advance, 0);
    assert.deepEqual(db.repairs[0].parts, []);
});

test('legacy repairs without IDs receive distinct lookup keys without changing receipt numbers', () => {
    const db = business.normalizeDatabase({
        repairs: [
            { receiptNo: 'OLD-001', customer: 'ليلى', price: 1200 },
            { receiptNo: 'OLD-002', customer: 'سامي', price: 800 }
        ], stock: [], sales: []
    });
    assert.notEqual(db.repairs[0].id, db.repairs[1].id);
    assert.equal(business.findRepair(db, db.repairs[0].id).receiptNo, 'OLD-001');
    assert.equal(business.findRepair(db, db.repairs[1].id).receiptNo, 'OLD-002');
});

test('language preference switches both interface language and layout direction', () => {
    const english = business.setLanguagePreference({ paperSize: '80' }, 'en');
    assert.equal(english.language, 'en');
    assert.equal(business.languageConfig(english.language).direction, 'ltr');
    const arabic = business.setLanguagePreference(english, 'ar');
    assert.equal(arabic.language, 'ar');
    assert.equal(business.languageConfig(arabic.language).direction, 'rtl');
    assert.equal(arabic.paperSize, '80');
});

test('English receipt labels coexist with unchanged Arabic customer-entered data', () => {
    const rows = business.repairReceiptRows({
        receiptNo: 'REP-00008', customer: 'محمد بن أحمد', phone: '0551234567',
        device: 'هاتف سامسونج', fault: 'تغيير الشاشة', inDate: '2026-03-01',
        outDate: '2026-03-02', fee: 700, advance: 200
    }, 'DZD', 'en');
    assert.ok(rows.some((row) => row.text === 'Customer: محمد بن أحمد'));
    assert.ok(rows.some((row) => row.text === 'Fault: تغيير الشاشة'));
    assert.ok(rows.some((row) => row.text.includes('Expected delivery: 2026-03-02')));
    assert.ok(rows.some((row) => row.text.endsWith('DZD')));
});

test('repair labels contain exactly the four required fields in both languages', () => {
    const repair = {
        receiptNo: 'REP-00009', customer: 'ليلى بوعلام', phone: '0551234567',
        device: 'Samsung A12', deviceCode: 'IMEI-123', fault: 'تغيير الشاشة', price: 3500,
        parts: [{ name: 'شاشة', qty: 1, unitCost: 500, unitPrice: 500 }]
    };
    const arabicRows = business.repairLabelRows(repair, 'ar');
    const englishRows = business.repairLabelRows(repair, 'en');
    assert.equal(arabicRows.length, 4);
    assert.equal(englishRows.length, 4);
    assert.deepEqual(englishRows, [
        'Receipt: REP-00009', 'Customer: ليلى بوعلام',
        'Fault: تغيير الشاشة', 'Total: 3500 DA'
    ]);
    assert.ok(arabicRows[0].includes('REP-00009'));
    assert.ok(arabicRows[1].includes('ليلى بوعلام'));
    assert.ok(arabicRows[2].includes('تغيير الشاشة'));
    assert.ok(arabicRows[3].includes('3500'));
    assert.ok(englishRows.some((row) => row === 'Total: 3500 DA'));
    for (const forbidden of ['0551234567', 'Samsung A12', 'IMEI-123', '2026', 'QR', 'Barcode']) {
        assert.ok(!arabicRows.join(' ').includes(forbidden));
        assert.ok(!englishRows.join(' ').includes(forbidden));
    }
});

test('label layout uses bold adaptive font and keeps every row inside label boundaries', () => {
    const rows = [
        { text: 'Receipt: REP-00009', bold: true },
        { text: 'Customer: ليلى بوعلام', bold: true },
        { text: 'Fault: شاشة مكسورة وتحتاج إلى استبدال سريع', bold: true },
        { text: 'Total: 3500 DA', bold: true }
    ];
    const measure = (text, fontSize) => Array.from(text).length * fontSize * 0.55;
    const layout = business.fitLabelLayout(rows, 384, 320, measure);
    assert.equal(layout.rows.length, 4);
    assert.ok(layout.rows.every((row) => row.bold && row.fontSize >= 20));
    for (const row of layout.rows) {
        assert.ok(row.x >= layout.marginX);
        assert.ok(row.x + row.width <= layout.width - layout.marginX);
        assert.ok(row.y >= layout.marginY);
        assert.ok(row.y + row.height <= layout.height - layout.marginY);
        assert.ok(row.lines.every((line) => measure(line, row.fontSize) <= row.width));
    }
    const small = business.fitLabelLayout(rows, 240, 120, measure);
    assert.ok(small.rows.every((row) => row.fontSize < layout.rows[0].fontSize));
    assert.ok(small.rows.every((row) => row.y + row.height <= 120 - small.marginY));
    assert.throws(() => business.fitLabelLayout(rows, 20, 10, measure), RangeError);
});

test('customer search finds by receipt and includes the customer’s complete repair history', () => {
    const db = business.normalizeDatabase({
        customers: [{ id: 2, name: 'ليلى بوعلام', phone: '0551000000' }],
        repairs: [
            { id: 1, customerId: 2, customer: 'ليلى بوعلام', phone: '0551000000', receiptNo: 'REP-00001', inDate: '2026-01-03', device: 'A12', fault: 'شاشة', price: 3000 },
            { id: 2, customerId: 2, customer: 'ليلى بوعلام', phone: '0551000000', receiptNo: 'REP-00002', inDate: '2026-02-04', device: 'iPhone', fault: 'بطارية', price: 1200 },
            { id: 3, customer: 'زبون آخر', phone: '0552000000', receiptNo: 'REP-00003', price: 900 }
        ], stock: [], sales: []
    });
    assert.deepEqual(business.customerRepairHistory(db, 'REP-00001').map((repair) => repair.receiptNo),
        ['REP-00001', 'REP-00002']);
    assert.deepEqual(business.customerRepairHistory(db, '055100').map((repair) => repair.receiptNo),
        ['REP-00001', 'REP-00002']);
});

test('directory search matches partial Arabic and English customer names without duplicate profiles', () => {
    const db = business.normalizeDatabase({
        customers: [{ id: 2, name: 'Layla Boualam', phone: '0551000000' }],
        repairs: [
            { id: 1, customerId: 2, customer: 'Layla Boualam', phone: '0551000000', receiptNo: 'REP-00001' },
            { id: 2, customerId: 2, customer: 'Layla Boualam', phone: '0551000000', receiptNo: 'REP-00002' }
        ], stock: [], sales: []
    });
    const english = business.searchCustomerDirectory(db, 'lay');
    const arabicDb = business.normalizeDatabase({
        customers: [{ id: 3, name: 'ليلى بوعلام', phone: '٠٥٥١٠٠٠٠٠٠' }],
        repairs: [{ id: 3, customerId: 3, customer: 'ليلى بوعلام', phone: '٠٥٥١٠٠٠٠٠٠', receiptNo: 'REP-00003' }],
        stock: [], sales: []
    });
    assert.equal(english.customers.length, 1);
    assert.equal(english.customers[0].repairs.length, 2);
    assert.equal(business.searchCustomerDirectory(arabicDb, 'بوع').customers.length, 1);
});

test('phone search normalizes Arabic digits and receipt search returns the exact record', () => {
    const db = business.normalizeDatabase({
        customers: [
            { id: 8, name: 'Nadia', phone: '0551234567' },
            { id: 10, name: 'Other', phone: '00008' }
        ],
        repairs: [
            { id: 8, customerId: 8, customer: 'Nadia', phone: '0551234567', receiptNo: 'REP-00008' },
            { id: 9, customerId: 8, customer: 'Nadia', phone: '0551234567', receiptNo: 'REP-00080' },
            { id: 10, customerId: 10, customer: 'Other', phone: '00008', receiptNo: 'REP-00010' }
        ], stock: [], sales: []
    });
    assert.deepEqual(business.searchCustomerDirectory(db, '٥٥١٢٣').customers[0].repairs
        .map((repair) => repair.receiptNo), ['REP-00008', 'REP-00080']);
    assert.deepEqual(business.searchCustomerDirectory(db, 'REP-00008').repairs
        .map((repair) => repair.receiptNo), ['REP-00008']);
    assert.deepEqual(business.searchCustomerDirectory(db, 'REP-00008').customers
        .map((customer) => customer.name), ['Nadia']);
});

test('customer profile includes all linked repairs and legacy records without customer IDs', () => {
    const db = business.normalizeDatabase({
        customers: [{ id: 4, name: 'Samira', phone: '0553000000' }],
        repairs: [
            { id: 1, customerId: 4, customer: 'Samira', phone: '0553000000', receiptNo: 'REP-00001',
                device: 'A12', deviceCode: 'IMEI-A', fault: 'Screen', inDate: '2026-01-01',
                outDate: '2026-01-03', status: 'تم التصليح', completionDate: '2026-01-02',
                price: 3500, advance: 500 },
            { id: 2, customer: 'Samira', phone: '0553000000', receiptNo: 'REP-00002',
                device: 'iPhone', fault: 'Battery', inDate: '2026-02-01', price: 1200 }
        ], stock: [], sales: []
    });
    const result = business.searchCustomerDirectory(db, 'Samira');
    assert.equal(result.customers.length, 1);
    const profile = business.customerProfile(db, result.customers[0].key);
    assert.equal(profile.repairs.length, 2);
    assert.deepEqual(profile.repairs.map((repair) => repair.receiptNo), ['REP-00001', 'REP-00002']);
    assert.equal(profile.repairs[0].deviceCode, 'IMEI-A');
    assert.equal(profile.repairs[0].completionDate, '2026-01-02');
    assert.equal(business.repairTotals(profile.repairs[0]).remaining, 3000);
});

test('repair details bind multiple records and history navigation can open each in turn', () => {
    const db = business.normalizeDatabase({
        repairs: [
            { id: 5, receiptNo: 'REP-00005', customer: 'ليلى', device: 'A12', fault: 'شاشة' },
            { id: 6, receiptNo: 'REP-00006', customer: 'سامي', device: 'iPhone', fault: 'بطارية' }
        ], stock: [], sales: []
    });
    const state = business.createNavigationState('repairs');
    business.navigate(state, { page: 'repairs', screen: 'repairDetails', repairId: 5 });
    assert.equal(business.findRepair(db, state.at(-1).repairId).receiptNo, 'REP-00005');
    assert.equal(business.navigateBack(state), true);
    assert.deepEqual(state.at(-1), { page: 'repairs', screen: 'page' });
    business.navigate(state, { page: 'repairs', screen: 'repairDetails', repairId: 6 });
    assert.equal(business.findRepair(db, state.at(-1).repairId).receiptNo, 'REP-00006');
    assert.equal(business.navigateBack(state), true);
    assert.deepEqual(state.at(-1), { page: 'repairs', screen: 'page' });
    assert.equal(business.navigateBack(state), false);
});

test('navigation distinguishes customer profiles and returns to the previous profile or tab', () => {
    const state = business.createNavigationState('home');
    business.navigate(state, { page: 'parties', screen: 'customerProfile', customerKey: 'customer-id:1' });
    business.navigate(state, { page: 'parties', screen: 'customerProfile', customerKey: 'customer-id:2' });
    assert.equal(state.length, 3);
    assert.equal(state.at(-1).customerKey, 'customer-id:2');
    assert.equal(business.navigateBack(state), true);
    assert.equal(state.at(-1).customerKey, 'customer-id:1');
    assert.equal(business.navigateBack(state), true);
    assert.deepEqual(state.at(-1), { page: 'home', screen: 'page' });
});
test('printer preferences keep protocols and separate printer addresses locally', () => {
    const settings = business.normalizeSettings({
        language: 'en', receiptProtocol: 'escpos', labelProtocol: 'tspl',
        paperSize: 'custom', customWidthMm: 62, customHeightMm: 35,
        receiptPrinter: '00:11:22:33:44:55', labelPrinter: 'AA:BB:CC:DD:EE:FF'
    });
    assert.equal(settings.receiptProtocol, 'escpos');
    assert.equal(settings.labelProtocol, 'tspl');
    assert.equal(settings.paperSize, 'custom');
    assert.equal(settings.customWidthMm, 62);
    assert.equal(settings.customHeightMm, 35);
    assert.equal(settings.receiptPrinter, '00:11:22:33:44:55');
    assert.equal(settings.labelPrinter, 'AA:BB:CC:DD:EE:FF');
});

test('label protocols produce their respective raster graphics commands', () => {
    const rgba = new Uint8Array(8 * 2 * 4);
    rgba.fill(255);
    const ascii = (bytes) => Buffer.from(bytes).toString('latin1');
    assert.match(ascii(business.labelProtocolBytes('tspl', 8, 2, rgba)), /^SIZE 1 mm,1 mm\r\n[\s\S]*BITMAP/);
    assert.match(ascii(business.labelProtocolBytes('zpl', 8, 2, rgba)), /^\^XA.*\^GFA,2,2,1,/);
    assert.match(ascii(business.labelProtocolBytes('epl', 8, 2, rgba)), /^N\r\nq8\r\nQ2,24\r\nGW0,0,1,2,/);
    assert.match(ascii(business.labelProtocolBytes('cpcl', 8, 2, rgba)), /^! 0 200 200 2 1\r\nPW 8\r\nEG 1 2 0 0 /);
    assert.deepEqual(Array.from(business.labelProtocolBytes('escpos', 8, 2, rgba).slice(0, 4)), [0x1d, 0x76, 0x30, 0]);
});

test('encodes ESC/POS raster rows using MSB-first pixels and splits tall images', () => {
    const rgba = new Uint8Array(8 * 2 * 4);
    rgba.fill(255);
    rgba[0] = rgba[1] = rgba[2] = 0;
    rgba[(7 * 4)] = rgba[(7 * 4) + 1] = rgba[(7 * 4) + 2] = 0;
    const bytes = business.escPosRasterBytes(8, 2, rgba);
    assert.deepEqual(Array.from(bytes.slice(0, 10)), [0x1d, 0x76, 0x30, 0, 1, 0, 2, 0, 0x81, 0]);

    const height = 201, tall = new Uint8Array(8 * height * 4);
    tall.fill(255);
    const chunked = business.escPosRasterBytes(8, height, tall);
    assert.deepEqual(Array.from(chunked.slice(0, 8)), [0x1d, 0x76, 0x30, 0, 1, 0, 200, 0]);
    assert.deepEqual(Array.from(chunked.slice(208, 216)), [0x1d, 0x76, 0x30, 0, 1, 0, 1, 0]);
});

test('rejects invalid raster dimensions', () => {
    assert.throws(() => business.escPosRasterBytes(2, 2, new Uint8Array(4)), RangeError);
});
