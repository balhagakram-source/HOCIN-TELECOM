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

test('calculates repair and sales profit independently and subtracts expenses', () => {
    const db = business.normalizeDatabase({
        repairs: [{ price: 2500, inDate: '2026-03-02' }],
        sales: [{ price: 800, buy: 500, qty: 2, date: '2026-03-02' }],
        expenses: [{ amount: 100, date: '2026-03-02' }]
    });
    assert.deepEqual(business.profitSummary(db, '2026-03-01', '2026-03-31'), {
        repairRevenue: 2500, sparePartCost: 0, repairProfit: 2500,
        salesProfit: 600, expenses: 100, totalProfit: 3000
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
        inDate: '2026-03-02', outDate: '2026-03-04', fee: 2500, advance: 500,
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
        repairs: [{ inDate: '2026-04-04', fee: 3500, price: 3500, advance: 2000, parts: [] }],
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

test('repair labels retain receipt number, customer, phone, and device in both languages', () => {
    const repair = {
        receiptNo: 'REP-00009', customer: 'ليلى بوعلام', phone: '0551234567',
        device: 'Samsung A12', fault: 'تغيير الشاشة', fee: 3000,
        parts: [{ name: 'شاشة', qty: 1, unitCost: 500, unitPrice: 500 }]
    };
    const arabicRows = business.repairLabelRows(repair, 'ar');
    const englishRows = business.repairLabelRows(repair, 'en');
    assert.ok(arabicRows[0].includes('REP-00009'));
    assert.ok(englishRows[0].includes('REP-00009'));
    assert.equal(arabicRows.length, 4);
    assert.equal(englishRows.length, 4);
    assert.ok(arabicRows.some((row) => row.includes('ليلى بوعلام')));
    assert.ok(englishRows.some((row) => row.includes('ليلى بوعلام')));
    assert.ok(arabicRows.some((row) => row.includes('تغيير الشاشة')));
    assert.ok(englishRows.some((row) => row.includes('تغيير الشاشة')));
    assert.ok(arabicRows.some((row) => row.includes('3500')));
    assert.ok(englishRows.some((row) => row === 'Total: 3500 DA'));
    assert.ok(!englishRows.join(' ').includes('0551234567'));
    assert.ok(!englishRows.join(' ').includes('Samsung A12'));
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

test('navigation stack returns from repair details and tabs to the previous screen', () => {
    const state = business.createNavigationState('home');
    business.navigate(state, 'parties');
    business.navigate(state, { page: 'repairs', screen: 'repairDetails', repairId: 5 });
    assert.equal(business.navigateBack(state), true);
    assert.deepEqual(state[state.length - 1], { page: 'parties', screen: 'page' });
    assert.equal(business.navigateBack(state), true);
    assert.deepEqual(state[state.length - 1], { page: 'home', screen: 'page' });
    assert.equal(business.navigateBack(state), false);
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
