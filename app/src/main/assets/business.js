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
        const repairIds = new Set(db.repairs.filter((item) => item.id != null && item.id !== '')
            .map((item) => String(item.id)));
        const receiptNumbers = new Set(db.repairs.map((item) => String(item.receiptNo || ''))
            .filter(Boolean));
        let nextLegacyReceipt = db.repairs.reduce((max, repair) => {
            const match = String(repair.receiptNo || '').match(/^REP-(\d+)$/);
            return match ? Math.max(max, Number(match[1])) : max;
        }, 0) + 1;
        db.repairs.forEach((item, index) => {
            if (item.id == null || item.id === '') {
                let id = `legacy-repair-${makeId()}`;
                while (repairIds.has(id)) id = `legacy-repair-${makeId()}`;
                item.id = id;
                repairIds.add(id);
            }
            item.fee = amount(item.fee == null ? item.price : item.fee);
            item.advance = amount(item.advance);
            if (!Array.isArray(item.parts)) item.parts = [];
            item.parts = item.parts.map((part) => ({
                ...part,
                name: String(part.name || ''),
                qty: Math.max(1, amount(part.qty) || 1),
                unitCost: amount(part.unitCost == null ? part.cost : part.unitCost),
                unitPrice: amount(part.unitPrice == null ? part.price : part.unitPrice)
            }));
            item.balance = repairTotals(item).remaining;
            if (!item.receiptNo) {
                const match = String(item.id || '').match(/\d+/);
                let receipt = String(item.id).startsWith('legacy-repair-') ? '' :
                    match ? 'REP-' + String(Number(match[0])).padStart(5, '0') : '';
                if (!receipt || receiptNumbers.has(receipt)) {
                    do {
                        receipt = 'REP-' + String(nextLegacyReceipt++).padStart(5, '0');
                    } while (receiptNumbers.has(receipt));
                }
                item.receiptNo = receipt;
                receiptNumbers.add(receipt);
            }
            if (isRepairCompleted(item) && !item.completionDate) {
                item.completionDate = item.deliveredDate || item.inDate || '';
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
            .reduce((sum, part) => sum + amount(part.unitPrice == null ? part.price : part.unitPrice) *
                Math.max(0, amount(part.qty) || 1), 0);
        const partsCost = (Array.isArray(repair.parts) ? repair.parts : [])
            .reduce((sum, part) => sum + amount(part.unitCost == null ? part.cost : part.unitCost) *
                Math.max(0, amount(part.qty) || 1), 0);
        const total = amount(repair.totalPrice != null
            ? repair.totalPrice
            : repair.price != null ? repair.price : fee + partsTotal);
        return {
            fee, advance, partsTotal, partsCost, total,
            repairProfit: total - partsCost,
            remaining: Math.max(0, total - advance)
        };
    }

    function consumeInventoryParts(stock, parts) {
        const required = new Map();
        (Array.isArray(parts) ? parts : []).forEach((part) => {
            const key = String(part.stockId);
            required.set(key, (required.get(key) || 0) + Math.max(1, amount(part.qty) || 1));
        });
        for (const [stockId, qty] of required) {
            const product = stock.find((item) => String(item.id) === stockId);
            if (!product || amount(product.qty) < qty) {
                throw new RangeError('Repair part is unavailable in inventory');
            }
        }
        for (const [stockId, qty] of required) {
            const product = stock.find((item) => String(item.id) === stockId);
            product.qty = amount(product.qty) - qty;
        }
    }

    function restoreInventoryParts(stock, parts) {
        (Array.isArray(parts) ? parts : []).forEach((part) => {
            const product = stock.find((item) => String(item.id) === String(part.stockId));
            if (product) product.qty = amount(product.qty) + Math.max(1, amount(part.qty) || 1);
        });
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

    function isRepairCompleted(repair) {
        return ['تم التصليح', 'تم التسليم', 'Repaired', 'Delivered'].includes(String(repair.status || ''));
    }

    function repairCompletionDate(repair) {
        return String(repair.completionDate || repair.deliveredDate || repair.inDate || '');
    }

    function findRepair(db, id) {
        if (!db || !Array.isArray(db.repairs) || id == null) return null;
        return db.repairs.find((repair) => repair.id != null && String(repair.id) === String(id)) || null;
    }

    function completeRepair(repair, date) {
        if (!repair || isRepairCompleted(repair)) return false;
        repair.status = 'تم التصليح';
        repair.completionDate = String(date || '');
        return true;
    }

    function setRepairWaiting(repair) {
        if (!repair || isRepairCompleted(repair)) return false;
        const changed = repair.status !== 'قيد الانتظار';
        repair.status = 'قيد الانتظار';
        return changed;
    }

    function periodBounds(type, value) {
        const period = String(value || '');
        if (type === 'month' && /^\d{4}-\d{2}$/.test(period)) {
            const [year, month] = period.split('-').map(Number);
            if (month >= 1 && month <= 12) {
                const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
                return { from: `${period}-01`, to: `${period}-${String(lastDay).padStart(2, '0')}` };
            }
        }
        if (type === 'year' && /^\d{4}$/.test(period)) {
            return { from: `${period}-01-01`, to: `${period}-12-31` };
        }
        throw new RangeError('Invalid reporting period');
    }

    function profitSummary(db, from, to) {
        const inRange = (entry, date) => {
            date = String(date || '');
            return (!from || date >= from) && (!to || date <= to);
        };
        const repairRecords = db.repairs.filter((repair) =>
            isRepairCompleted(repair) && inRange(repair, repairCompletionDate(repair))
        );
        const repairRevenue = repairRecords
            .reduce((sum, item) => sum + repairTotals(item).total, 0);
        const sparePartCost = repairRecords
            .reduce((sum, item) => sum + repairTotals(item).partsCost, 0);
        const repairProfit = repairRevenue - sparePartCost;
        const salesRecords = db.sales.filter((sale) => inRange(sale, sale.date));
        const salesRevenue = salesRecords
            .reduce((sum, item) => sum + amount(item.price) * amount(item.qty), 0);
        const salesCost = salesRecords
            .reduce((sum, item) => sum + amount(item.buy) * amount(item.qty), 0);
        const salesProfit = salesRevenue - salesCost;
        const expenses = db.expenses.filter((expense) => inRange(expense, expense.date))
            .reduce((sum, item) => sum + amount(item.amount), 0);
        return {
            repairRevenue, sparePartCost, repairProfit,
            salesRevenue, salesCost, salesProfit, expenses,
            totalProfit: repairProfit + salesProfit
        };
    }

    function fitLabelLayout(rows, width, height, measureText) {
        if (!Array.isArray(rows) || rows.length !== 4 || !Number.isInteger(width) ||
            !Number.isInteger(height) || width < 1 || height < 1 || typeof measureText !== 'function') {
            throw new RangeError('Invalid label layout');
        }
        const marginX = Math.max(3, Math.round(width * 0.03));
        const marginY = Math.max(2, Math.round(height * 0.04));
        const availableWidth = width - marginX * 2;
        const availableHeight = height - marginY * 2;
        const wrap = (text, fontSize) => {
            const words = String(text).trim().split(/\s+/).filter(Boolean);
            const lines = [];
            let line = '';
            words.forEach((word) => {
                const candidate = line ? `${line} ${word}` : word;
                if (line && measureText(candidate, fontSize) > availableWidth) {
                    lines.push(line);
                    line = word;
                } else {
                    line = candidate;
                }
            });
            if (line) lines.push(line);
            return lines.length ? lines : [''];
        };
        const maxFont = Math.min(34, Math.floor(availableHeight / rows.length));
        for (let fontSize = maxFont; fontSize >= 9; fontSize--) {
            const lines = rows.map((row) => wrap(row.text == null ? row : row.text, fontSize));
            const lineHeight = Math.ceil(fontSize * 1.18);
            const gap = Math.max(1, Math.floor(fontSize * 0.16));
            const neededHeight = lines.reduce((sum, rowLines) => sum + rowLines.length * lineHeight, 0) +
                gap * (rows.length - 1);
            if (neededHeight > availableHeight) continue;
            let y = marginY + Math.floor((availableHeight - neededHeight) / 2);
            const fittedRows = rows.map((row, index) => {
                const rowHeight = lines[index].length * lineHeight;
                const fitted = {
                    text: row.text == null ? String(row) : String(row.text),
                    lines: lines[index], x: marginX, y, width: availableWidth,
                    height: rowHeight, fontSize, bold: Boolean(row.bold),
                    direction: row.direction || 'auto'
                };
                y += rowHeight + gap;
                return fitted;
            });
            return { width, height, marginX, marginY, rows: fittedRows };
        }
        throw new RangeError('Label is too small to fit all required text');
    }

    function searchText(value) {
        return String(value || '').normalize('NFKC').toLocaleLowerCase()
            .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x660))
            .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x6f0));
    }

    function searchPhone(value) {
        return searchText(value).replace(/\D/g, '');
    }

    function legacyCustomerKey(person, fallback) {
        const phone = searchPhone(person.phone);
        const name = searchText(person.name || person.customer);
        return phone ? `legacy-phone:${phone}` : name ? `legacy-name:${name}` : `legacy-empty:${fallback}`;
    }

    function customerGroups(db) {
        const groups = new Map();
        const values = (Array.isArray(db.customers) ? db.customers : []);
        const repairs = Array.isArray(db.repairs) ? db.repairs : [];
        const create = (key, person) => {
            const group = {
                key, customerId: person.customerId == null ? person.id : person.customerId,
                name: String(person.name || person.customer || ''),
                phone: String(person.phone || ''), repairs: []
            };
            groups.set(key, group);
            return group;
        };
        values.forEach((customer, index) => {
            const key = customer.id != null
                ? `customer-id:${String(customer.id)}`
                : legacyCustomerKey(customer, index);
            const group = groups.get(key) || create(key, customer);
            if (!group.name && customer.name) group.name = String(customer.name);
            if (!group.phone && customer.phone) group.phone = String(customer.phone);
        });
        repairs.forEach((repair, index) => {
            let group;
            if (repair.customerId != null) {
                const key = `customer-id:${String(repair.customerId)}`;
                group = groups.get(key) || create(key, repair);
            } else {
                const phone = searchPhone(repair.phone);
                const name = searchText(repair.customer);
                group = Array.from(groups.values()).find((candidate) =>
                    phone && searchPhone(candidate.phone) === phone &&
                    (!name || searchText(candidate.name) === name)
                ) || (phone ? Array.from(groups.values()).find((candidate) =>
                    searchPhone(candidate.phone) === phone
                ) : null) || (name ? Array.from(groups.values()).find((candidate) =>
                    searchText(candidate.name) === name
                ) : null);
                if (!group) {
                    const key = legacyCustomerKey(repair, index);
                    group = groups.get(key) || create(key, repair);
                }
            }
            if (!group.name && repair.customer) group.name = String(repair.customer);
            if (!group.phone && repair.phone) group.phone = String(repair.phone);
            if (!group.repairs.includes(repair)) group.repairs.push(repair);
        });
        return Array.from(groups.values());
    }

    function searchCustomerDirectory(db, query) {
        const term = searchText(query).trim();
        if (!term) return { customers: [], repairs: [] };
        const phoneTerm = searchPhone(query);
        const repairs = Array.isArray(db.repairs) ? db.repairs : [];
        const exactReceiptMatches = repairs.filter((repair) =>
            searchText(repair.receiptNo) === term
        );
        const receiptMatches = exactReceiptMatches.length ? exactReceiptMatches : repairs.filter((repair) =>
            searchText(repair.receiptNo).includes(term)
        );
        const receiptQuery = /^rep-/.test(term);
        const customers = customerGroups(db).filter((group) =>
            receiptQuery
                ? receiptMatches.some((repair) => group.repairs.includes(repair))
                : searchText(group.name).includes(term) ||
                    (phoneTerm && searchPhone(group.phone).includes(phoneTerm)) ||
                    group.repairs.some((repair) =>
                        searchText(repair.customer).includes(term) ||
                        (phoneTerm && searchPhone(repair.phone).includes(phoneTerm))
                    )
        );
        return { customers, repairs: receiptMatches };
    }

    function customerProfile(db, key) {
        return customerGroups(db).find((group) => group.key === String(key)) || null;
    }

    function customerRepairHistory(db, query) {
        const directory = searchCustomerDirectory(db, query);
        const seen = new Set();
        return directory.customers.flatMap((group) => group.repairs).filter((repair) => {
            if (seen.has(repair)) return false;
            seen.add(repair);
            return true;
        });
    }

    function createNavigationState(page) {
        return [{ page: page || 'home', screen: 'page' }];
    }

    function navigate(state, destination) {
        const current = state[state.length - 1];
        const next = typeof destination === 'string'
            ? { page: destination, screen: 'page' }
            : { ...destination };
        if (current && current.page === next.page && current.screen === next.screen &&
            current.repairId === next.repairId && current.customerKey === next.customerKey) return state;
        state.push(next);
        return state;
    }

    function navigateBack(state) {
        if (!Array.isArray(state) || state.length <= 1) return false;
        state.pop();
        return true;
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

    function createBackup(db, settings) {
        return {
            format: 'hocin-telecom-backup',
            version: 1,
            exportedAt: new Date().toISOString(),
            db: normalizeDatabase(JSON.parse(JSON.stringify(db))),
            settings: normalizeSettings(settings)
        };
    }

    function restoreBackup(currentDb, currentSettings, backup) {
        if (!backup || typeof backup !== 'object' || Array.isArray(backup)) {
            throw new TypeError('Invalid backup document');
        }
        const wrapped = backup.format === 'hocin-telecom-backup' && backup.db &&
            typeof backup.db === 'object' && !Array.isArray(backup.db);
        const incomingDb = wrapped ? backup.db : backup;
        if (!Array.isArray(incomingDb.repairs) || !Array.isArray(incomingDb.stock) ||
            !Array.isArray(incomingDb.sales)) {
            throw new TypeError('Backup is missing required legacy collections');
        }
        const nextSettings = wrapped && backup.settings
            ? normalizeSettings(backup.settings)
            : normalizeSettings(currentSettings);
        return {
            db: mergeDatabase(currentDb, incomingDb),
            settings: nextSettings
        };
    }

    function repairReceiptRows(repair, currency, language) {
        const totals = repairTotals(repair);
        const en = language === 'en';
        const label = en
            ? { title: 'REPAIR RECEIPT', customer: 'Customer: ', phone: 'Phone: ', device: 'Device: ', code: 'Device code: ', fault: 'Fault: ', received: 'Received: ', total: 'Total charged: ', advance: 'Advance: ', remaining: 'Remaining: ', parts: 'Spare parts: ', thanks: 'Thank you' }
            : { title: 'وصل تصليح', customer: 'الزبون: ', phone: 'رقم الهاتف: ', device: 'نوع الجهاز: ', code: 'رمز الجهاز: ', fault: 'العطل: ', received: 'تاريخ الاستلام: ', delivery: 'التسليم المتوقع: ', total: 'الإجمالي على الزبون: ', advance: 'التسبيق: ', remaining: 'الباقي: ', parts: 'قطع الغيار: ', thanks: 'شكرا لثقتكم بنا' };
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
            { text: label.total + formatAmount(totals.total) + ' ' + currency },
            { text: label.advance + formatAmount(totals.advance) + ' ' + currency },
            { text: label.remaining + formatAmount(totals.remaining) + ' ' + currency },
            ...(repair.parts || []).map((part) => {
                const unitPrice = amount(part.unitPrice == null ? part.price : part.unitPrice);
                return {
                    text: label.parts + part.name + ' × ' + (part.qty || 1) +
                        (unitPrice > 0 ? ' · ' + formatAmount(unitPrice * (part.qty || 1)) + ' ' + currency : '')
                };
            }),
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
        const total = repairTotals(repair).total;
        const price = total.toLocaleString('en-US', { useGrouping: false });
        return language === 'en'
            ? [`Receipt: ${repair.receiptNo || ''}`, `Customer: ${repair.customer || ''}`,
                `Fault: ${repair.fault || ''}`, `Total: ${price} DA`]
            : [`رقم الوصل: ${repair.receiptNo || ''}`, `الزبون: ${repair.customer || ''}`,
                `العطل: ${repair.fault || ''}`, `الإجمالي: ${price} دج`];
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
        COLLECTIONS, normalizeDatabase, amount, repairTotals, consumeInventoryParts, restoreInventoryParts,
        languageConfig, normalizeSettings,
        setLanguagePreference, nextReceiptNo, isRepairCompleted, repairCompletionDate, findRepair,
        completeRepair, setRepairWaiting,
        periodBounds, profitSummary, fitLabelLayout,
        customerRepairHistory, searchCustomerDirectory, customerProfile,
        createNavigationState, navigate, navigateBack,
        lowStockItems, partyBalance, mergeDatabase, createBackup, restoreBackup, repairReceiptRows,
        repairLabelRows, escPosRasterBytes, labelProtocolBytes, bytesToBase64, makeId
    };
});
