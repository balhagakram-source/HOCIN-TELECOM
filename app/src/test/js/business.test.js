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
        repairProfit: 2500, salesProfit: 600, expenses: 100, totalProfit: 3000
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
    assert.deepEqual(total, { fee: 2500, advance: 1000, partsTotal: 1500, total: 4000, remaining: 3000 });
    assert.equal(business.repairTotals({ fee: 100, advance: 200, parts: [] }).remaining, 0);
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
        device: 'Samsung A12'
    };
    const arabicRows = business.repairLabelRows(repair, 'ar');
    const englishRows = business.repairLabelRows(repair, 'en');
    assert.ok(arabicRows[0].includes('REP-00009'));
    assert.ok(englishRows[0].includes('REP-00009'));
    for (const rows of [arabicRows, englishRows]) {
        assert.ok(rows.some((row) => row.includes('ليلى بوعلام')));
        assert.ok(rows.includes('0551234567'));
        assert.ok(rows.includes('Samsung A12'));
    }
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
