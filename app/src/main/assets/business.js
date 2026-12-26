(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    root.HocinBusiness = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    const COLLECTIONS = [
        'repairs', 'stock', 'sales', 'customers', 'suppliers',
        'purchases', 'payments', 'expenses', 'cashEntries'
    ];

    function normalizeDatabase(value) {
        const db = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
        COLLECTIONS.forEach((key) => {
            if (!Array.isArray(db[key])) db[key] = [];
        });
        db.version = Math.max(Number(db.version) || 0, 2);
        db.repairs.forEach((item) => {
            if (item.price == null) item.price = 0;
            item.fee = amount(item.fee == null ? item.price : item.fee);
            item.advance = amount(item.advance);
            if (!Array.isArray(item.parts)) item.parts = [];
            item.parts = item.parts.map((part) => ({
                name: String(part.name || ''),
                price: amount(part.price)
            }));
            item.balance = repairTotals(item).remaining;
            if (!item.receiptNo) {
                const match = String(item.id || '').match(/\d+/);
                item.receiptNo = 'REP-' + String(match ? Number(match[0]) : 0).padStart(5, '0');
            }
        });
        db.stock.forEach((item) => {
            if (item.qty == null) item.qty = 0;
            if (item.buy == null) item.buy = 0;
            if (item.sell == null) item.sell = 0;
            if (item.minQty == null) item.minQty = 2;
        });
        return db;
    }

    function amount(value) {
        const n = Number(value);
        return Number.isFinite(n) ? n : 0;
    }

    function repairTotals(repair) {
        const fee = amount(repair.fee == null ? repair.price : repair.fee);
        const advance = amount(repair.advance);
        const partsTotal = (Array.isArray(repair.parts) ? repair.parts : [])
            .reduce((sum, part) => sum + amount(part.price), 0);
        const total = fee + partsTotal;
        return { fee, advance, partsTotal, total, remaining: Math.max(0, total - advance) };
    }

    function languageConfig(language) {
        return language === 'en'
            ? { language: 'en', direction: 'ltr' }
            : { language: 'ar', direction: 'rtl' };
    }

    function nextReceiptNo(db) {
        const next = db.repairs.reduce((max, repair) => {
            const match = String(repair.receiptNo || '').match(/^REP-(\d+)$/);
            return match ? Math.max(max, Number(match[1])) : max;
        }, 0) + 1;
        return 'REP-' + String(next).padStart(5, '0');
    }

    function normalizeSettings(value) {
        const settings = value && typeof value === 'object' ? value : {};
        const protocols = ['auto', 'escpos', 'tspl', 'zpl', 'epl', 'cpcl'];
        const paperSizes = ['58', '80', 'custom'];
        return {
            language: languageConfig(settings.language).language,
            receiptProtocol: protocols.includes(settings.receiptProtocol) ? settings.receiptProtocol : 'auto',
            labelProtocol: protocols.includes(settings.labelProtocol) ? settings.labelProtocol : 'auto',
            paperSize: paperSizes.includes(String(settings.paperSize)) ? String(settings.paperSize) : '58',
            customWidthMm: Math.max(30, Math.min(100, amount(settings.customWidthMm) || 58)),
            customHeightMm: Math.max(10, Math.min(200, amount(settings.customHeightMm) || 40)),
            receiptPrinter: String(settings.receiptPrinter || ''),
            labelPrinter: String(settings.labelPrinter || '')
        };
    }

    function setLanguagePreference(settings, language) {
        return { ...normalizeSettings(settings), language: languageConfig(language).language };
    }

    function profitSummary(db, from, to) {
        const inRange = (entry) => {
            const date = String(entry.date || entry.inDate || '');
            return (!from || date >= from) && (!to || date <= to);
        };
        const repairProfit = db.repairs.filter(inRange)
            .reduce((sum, item) => sum + amount(item.price), 0);
        const salesProfit = db.sales.filter(inRange)
            .reduce((sum, item) => sum + (amount(item.price) - amount(item.buy)) * amount(item.qty), 0);
        const expenses = db.expenses.filter(inRange)
            .reduce((sum, item) => sum + amount(item.amount), 0);
        return { repairProfit, salesProfit, expenses, totalProfit: repairProfit + salesProfit - expenses };
    }

    function lowStockItems(db) {
        return db.stock.filter((item) => amount(item.qty) <= amount(item.minQty));
    }

    function partyBalance(db, type, partyId) {
        const customer = type === 'customer';
        const salesDue = customer ? db.sales
            .filter((sale) => String(sale.customerId || '') === String(partyId))
            .reduce((sum, sale) => sum + Math.max(0, amount(sale.price) * amount(sale.qty) - amount(sale.paid)), 0) : 0;
        const repairDue = customer ? db.repairs
            .filter((repair) => String(repair.customerId || '') === String(partyId))
            .reduce((sum, repair) => sum + repairTotals(repair).remaining, 0) : 0;
        const purchasesDue = !customer ? db.purchases
            .filter((purchase) => String(purchase.supplierId || '') === String(partyId))
            .reduce((sum, purchase) => sum + Math.max(0, amount(purchase.total) - amount(purchase.paid)), 0) : 0;
        const payments = db.payments
            .filter((payment) => payment.partyType === type && String(payment.partyId) === String(partyId))
            .reduce((sum, payment) => sum + amount(payment.amount), 0);
        return Math.max(0, (salesDue + repairDue + purchasesDue) - payments);
    }

    function mergeDatabase(current, imported) {
        const merged = normalizeDatabase(current);
        const incoming = normalizeDatabase(imported);
        COLLECTIONS.forEach((key) => {
            const records = new Map(merged[key].map((item, index) => [
                item.id == null ? `legacy-${key}-${index}` : String(item.id), item
            ]));
            incoming[key].forEach((item, index) => {
                const id = item.id == null ? `import-${key}-${index}` : String(item.id);
                if (!records.has(id)) records.set(id, item);
            });
            merged[key] = Array.from(records.values());
        });
        return normalizeDatabase(merged);
    }

    function repairReceiptRows(repair, currency, language) {
        const totals = repairTotals(repair);
        const en = language === 'en';
        const label = en
            ? { title: 'REPAIR RECEIPT', customer: 'Customer: ', phone: 'Phone: ', device: 'Device: ', code: 'Device code: ', fault: 'Fault: ', received: 'Received: ', fee: 'Repair fee: ', advance: 'Advance: ', remaining: 'Remaining: ', parts: 'Spare parts: ', thanks: 'Thank you' }
            : { title: 'وصل تصليح', customer: 'الزبون: ', phone: 'رقم الهاتف: ', device: 'نوع الجهاز: ', code: 'رمز الجهاز: ', fault: 'العطل: ', received: 'تاريخ الاستلام: ', delivery: 'التسليم المتوقع: ', fee: 'أجرة التصليح: ', advance: 'التسبيق: ', remaining: 'الباقي: ', parts: 'قطع الغيار: ', thanks: 'شكرا لثقتكم بنا' };
        if (en) label.delivery = 'Expected delivery: ';
        return [
            { text: 'HOCIN TELECOM', bold: true, direction: 'ltr' },
            { text: label.title, bold: true },
            { text: '------------------------------', direction: 'ltr' },
            { text: 'Receipt: ' + (repair.receiptNo || ''), direction: 'ltr' },
            { text: label.customer + (repair.customer || '') },
            { text: label.phone + (repair.phone || '') },
            { text: label.device + (repair.device || '') },
            { text: label.code + (repair.deviceCode || '-') },
            { text: label.fault + (repair.fault || '') },
            { text: label.received + (repair.inDate || '-') },
            { text: label.delivery + (repair.outDate || '-') },
            { text: label.fee + formatAmount(totals.fee) + ' ' + currency },
            { text: label.advance + formatAmount(totals.advance) + ' ' + currency },
            { text: label.remaining + formatAmount(totals.remaining) + ' ' + currency },
            ...(repair.parts || []).map((part) => ({
                text: label.parts + part.name + ' · ' + formatAmount(part.price) + ' ' + currency
            })),
            { text: '------------------------------', direction: 'ltr' },
            { text: label.thanks }
        ];
    }

    function formatAmount(value) {
        return amount(value).toLocaleString('fr-FR');
    }

    function packedRaster(width, height, rgba, threshold) {
        if (!Number.isInteger(width) || width < 1 || !Number.isInteger(height) || height < 1 ||
            !rgba || rgba.length !== width * height * 4) {
            throw new RangeError('Invalid raster dimensions or pixels');
        }
        const rowBytes = Math.ceil(width / 8), pixels = new Uint8Array(rowBytes * height);
        for (let y = 0; y < height; y++) {
            for (let bx = 0; bx < rowBytes; bx++) {
                let bits = 0;
                for (let bit = 0; bit < 8; bit++) {
                    const x = bx * 8 + bit;
                    if (x >= width) continue;
                    const p = (y * width + x) * 4;
                    const luminance = (rgba[p] * 299 + rgba[p + 1] * 587 + rgba[p + 2] * 114) / 1000;
                    if (rgba[p + 3] > 127 && luminance < (threshold || 180)) bits |= 0x80 >> bit;
                }
                pixels[y * rowBytes + bx] = bits;
            }
        }
        return { rowBytes, pixels };
    }

    function escPosRasterBytes(width, height, rgba, threshold) {
        const packed = packedRaster(width, height, rgba, threshold);
        const { rowBytes, pixels } = packed, output = [];
        for (let startY = 0; startY < height; startY += 200) {
            const rows = Math.min(200, height - startY);
            output.push(0x1d, 0x76, 0x30, 0x00, rowBytes & 255, rowBytes >> 8, rows & 255, rows >> 8);
            for (let y = startY; y < startY + rows; y++) {
                for (let bx = 0; bx < rowBytes; bx++) output.push(pixels[y * rowBytes + bx]);
            }
        }
        return Uint8Array.from(output);
    }

    function labelProtocolBytes(protocol, width, height, rgba) {
        const { rowBytes, pixels } = packedRaster(width, height, rgba);
        const ascii = (text) => Array.from(text, (character) => character.charCodeAt(0));
        if (protocol === 'auto' || protocol === 'escpos') return escPosRasterBytes(width, height, rgba);
        if (protocol === 'tspl') {
            return Uint8Array.from([
                ...ascii(`SIZE ${Math.max(1, Math.round(width / 8))} mm,${Math.max(1, Math.round(height / 8))} mm\r\nGAP 2 mm,0 mm\r\nDIRECTION 1\r\nCLS\r\nBITMAP 0,0,${rowBytes},${height},0,`),
                ...pixels, ...ascii('\r\nPRINT 1,1\r\n')
            ]);
        }
        if (protocol === 'zpl') {
            const hex = Array.from(pixels, (byte) => byte.toString(16).padStart(2, '0')).join('').toUpperCase();
            return Uint8Array.from(ascii(`^XA^PW${width}^LL${height}^FO0,0^GFA,${pixels.length},${pixels.length},${rowBytes},${hex}^FS^XZ\n`));
        }
        if (protocol === 'epl') {
            return Uint8Array.from([
                ...ascii(`N\r\nq${width}\r\nQ${height},24\r\nGW0,0,${rowBytes},${height},`),
                ...pixels, ...ascii('\r\nP1\r\n')
            ]);
        }
        if (protocol === 'cpcl') {
            return Uint8Array.from([
                ...ascii(`! 0 200 200 ${height} 1\r\nPW ${width}\r\nEG ${rowBytes} ${height} 0 0 `),
                ...pixels, ...ascii('\r\nPRINT\r\n')
            ]);
        }
        throw new RangeError('Unsupported printer protocol');
    }

    function repairLabelRows(repair, language) {
        return language === 'en'
            ? [`Receipt: ${repair.receiptNo || ''}`, repair.customer || '', repair.phone || '', repair.device || '']
            : [`رقم الوصل: ${repair.receiptNo || ''}`, repair.customer || '', repair.phone || '', repair.device || ''];
    }

    function bytesToBase64(bytes) {
        let binary = '';
        for (let i = 0; i < bytes.length; i += 0x8000) {
            binary += String.fromCharCode.apply(null, bytes.subarray(i, Math.min(i + 0x8000, bytes.length)));
        }
        return typeof btoa === 'function' ? btoa(binary) : Buffer.from(bytes).toString('base64');
    }

    function makeId() {
        return Date.now() * 1000 + Math.floor(Math.random() * 1000);
    }

    return {
        COLLECTIONS, normalizeDatabase, amount, repairTotals, languageConfig, normalizeSettings,
        setLanguagePreference, nextReceiptNo,
        profitSummary, lowStockItems, partyBalance, mergeDatabase, repairReceiptRows,
        repairLabelRows, escPosRasterBytes, labelProtocolBytes, bytesToBase64, makeId
    };
});
