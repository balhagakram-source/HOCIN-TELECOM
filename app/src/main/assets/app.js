(function () {
    'use strict';
    const $ = (id) => document.getElementById(id);
    const today = new Date().toLocaleDateString('en-CA');
    let settings;
    try {
        settings = HocinBusiness.normalizeSettings(JSON.parse(localStorage.getItem('hocinSettings') || '{}'));
    } catch (error) {
        settings = HocinBusiness.normalizeSettings({});
    }
    const translations = {
        'إدارة المحل · يعمل دون إنترنت': 'Shop management · Works offline',
        'الرئيسية': 'Dashboard', 'التصليحات': 'Repairs', 'المنتجات والمخزون': 'Products & stock',
        'المبيعات': 'Sales', 'الزبائن والموردون': 'Customers & suppliers', 'المشتريات': 'Purchases',
        'المصاريف': 'Expenses', 'الصندوق': 'Cash register', 'التقارير': 'Reports', 'النسخ والطباعة': 'Backup & printing',
        'تنبيهات المخزون': 'Stock alerts', 'آخر التصليحات': 'Recent repairs', 'آخر العمليات': 'Recent activity',
        'تسجيل تصليح جديد': 'Register repair', '1 · الجهاز': '1 · Device', '2 · التكاليف': '2 · Charges',
        '3 · قطع الغيار': '3 · Spare parts', 'اختيار زبون موجود': 'Select an existing customer',
        'زبون جديد': 'New customer', 'اسم الزبون (مطلوب)': 'Customer name (required)', 'اسم الزبون': 'Customer name',
        'رقم الهاتف': 'Phone number', 'الماركة والموديل (مطلوب)': 'Brand and model (required)',
        'نوع الهاتف': 'Device model', 'رمز الجهاز / IMEI (اختياري)': 'Device code / IMEI (optional)',
        'وصف العطل (مطلوب)': 'Fault description (required)', 'المشكل / العطل': 'Fault description',
        'تاريخ الاستلام': 'Received date', 'موعد التسليم المتوقع': 'Expected delivery date', 'تاريخ التسليم المتوقع': 'Expected delivery date',
        'التسليم المتوقع: ': 'Expected delivery: ', 'رقم الوصل': 'Receipt number',
        'الحالة': 'Status', 'قيد الانتظار': 'Waiting', 'قيد التصليح': 'In repair', 'تم التصليح': 'Repaired',
        'الهاتف في الانتظار': 'Waiting for phone', 'إتمام التصليح': 'Mark as repaired',
        'تاريخ إتمام التصليح': 'Completion date',
        'تم التسليم': 'Delivered', 'غير قابل للتصليح': 'Unrepairable',         'ملاحظات': 'Notes',
        'التالي: التكاليف': 'Next: charges', 'السابق': 'Back', 'التالي: قطع الغيار': 'Next: spare parts',
        'أجرة التصليح (دج)': 'Repair fee (DZD)', 'سعر التصليح (دج)': 'Repair fee (DZD)',
        'إجمالي السعر للزبون (يشمل التركيب والقطع) (دج)': 'Total customer price (parts and installation included) (DZD)',
        'التسبيق (دج)': 'Advance payment (DZD)', 'التسبيق': 'Advance payment',
        'المتبقي': 'Balance due', 'اسم قطعة الغيار': 'Spare part name', 'سعر القطعة (دج)': 'Part price (DZD)',
        'إضافة القطعة': 'Add part', 'إجمالي القطع:': 'Parts total:', 'الإجمالي مع الأجرة:': 'Total with fee:',
        '0 دج': '0 DZD', 'نوع الحركة': 'Movement type',
        'حفظ التصليح': 'Save repair', 'سجل التصليحات': 'Repair history', 'تفاصيل التصليح': 'Repair details',
        'المتبقي': 'Balance due', 'إجمالي القطع': 'Parts total', 'الإجمالي مع الأجرة': 'Total with fee',
        'رجوع': 'Back', 'حذف': 'Delete', 'عرض التفاصيل': 'View details', 'طباعة الوصل': 'Print receipt',
        'طباعة وصل 58 مم': 'Print receipt', 'طباعة ملصق الجهاز': 'Print device label',
        'تأكيد التسليم': 'Mark as delivered', 'حفظ التعديلات': 'Save changes',
        'بحث الزبائن وسجل التصليحات': 'Customer search & repair history',
        'ابحث بالاسم أو الهاتف أو رقم الوصل': 'Search by name, phone, or receipt number',
        'اسم، رقم هاتف، REP-00001': 'Name, phone, REP-00001',
        'بحث': 'Search', 'سجل التصليحات': 'Repair history', 'لا توجد نتائج': 'No results',
        'أدخل اسم الزبون أو هاتفه أو رقم الوصل': 'Enter customer name, phone, or receipt number',
        'إيرادات التصليحات': 'Repair revenue', 'رأس مال قطع الغيار': 'Spare-part capital cost',
        'صافي ربح التصليحات': 'Net repair profit', 'إجمالي صافي الربح': 'Total net profit',
        'الفترة': 'Period', 'شهري': 'Monthly', 'سنوي': 'Yearly', 'الشهر': 'Month',
        'السنة': 'Year', 'إيرادات المبيعات': 'Sales revenue', 'تكلفة المنتجات المباعة': 'Cost of goods sold',
        'اختر فترة صالحة': 'Select a valid reporting period',
        'تكلفة القطع:': 'Part cost:',
        'تفاصيل التصليح غير متاحة': 'Repair details are unavailable',
        'ابحث برقم الوصل أو اسم الزبون أو رقم الهاتف': 'Search by receipt number, customer name, or phone',
        'بحث برقم الوصل أو اسم الزبون أو الهاتف': 'Search by receipt number, customer name, or phone',
        'نتائج البحث': 'Search results', 'الزبائن المطابقون': 'Matching customers',
        'التصليحات المطابقة': 'Matching repairs', 'عرض ملف الزبون': 'Open customer profile',
        'فتح تفاصيل التصليح': 'Open repair details', 'ملف الزبون': 'Customer profile',
        'سجل التصليحات الكامل': 'Complete repair history', 'عدد التصليحات: ': 'Repairs: ',
        'لا توجد تصليحات لهذا الزبون': 'No repairs for this customer',
        'الزبون غير موجود': 'Customer not found', 'إجمالي السعر': 'Total price',
        'تاريخ إتمام التصليح': 'Completion date', 'تاريخ التسليم': 'Delivery date',
        'يمكنك استخدام شريط البحث أعلى الشاشة من أي تبويب.': 'Use the search bar at the top from any tab.',
        'تشمل الإيرادات والتكاليف التصليحات المكتملة فقط، حسب تاريخ إتمام التصليح. لا تُضاف التسبيقات مرة ثانية. ربح التصليح = إجمالي السعر المسجل للزبون − تكلفة قطع الغيار. الربح الصافي الكلي = صافي ربح التصليحات المكتملة + صافي ربح المبيعات.':
            'Revenue and costs include completed repairs only, grouped by completion date. Advances are not counted again. Repair profit = total customer price − spare-part cost. Total net profit = completed repair profit + sales profit.',
        'الملصق أصغر من أن يستوعب النص كاملاً؛ زِد ارتفاعه من إعدادات الطابعة':
            'The label is too small to fit all text; increase its height in printer settings.',
        'إجمالي السعر المسجل:': 'Recorded total price:',
        'تكلفة قطع الغيار:': 'Spare-part cost:',
        'إجمالي سعر الزبون': 'Customer total price', 'تكلفة قطع الغيار': 'Spare-part cost',
        'صافي ربح التصليح': 'Net repair profit', 'التكلفة': 'Cost', 'المتوفر': 'Available',
        'اختر قطعة من المخزون': 'Select an inventory part',
        'قطعة من المخزون': 'Inventory part', 'الكمية المستخدمة': 'Quantity used',
        'سعر القطعة للزبون (دج)': 'Customer price per part (DZD)',
        'إيراد التصليحات هو إجمالي سعر الزبون. صافي ربح التصليح = الإيراد − تكلفة قطع المخزون المستخدمة. لا تُضاف التسبيقات مرة ثانية إلى الإيراد. ربح المبيعات = (سعر البيع − تكلفة الوحدة) × الكمية، وصافي الربح الكلي يخصم المصاريف.':
            'Repair revenue is the customer total. Net repair profit = revenue minus the cost of inventory parts used. Advances are not added to revenue a second time. Sales profit = (sale price − unit cost) × quantity; total net profit subtracts expenses.',
        'عرض التفاصيل': 'View details', 'تم إرسال الوصل للطابعة': 'Receipt sent to printer',
        'تم إرسال الاختبار للطابعة': 'Test sent to printer', 'دعم الطباعة غير متاح في هذا الإصدار': 'Printer support is unavailable in this version',
        'تعذر حفظ إعدادات الطابعة: ': 'Could not save printer settings: ',
        'تعذر قراءة بيانات hocinDB: ': 'Could not read hocinDB: ',
        'تعذر حفظ البيانات محلياً: ': 'Could not save local data: ',
        'إضافة منتج / قطعة غيار': 'Add product / spare part', 'اسم المنتج': 'Product name',
        'الباركود': 'Barcode', 'الكمية': 'Quantity', 'حد التنبيه للمخزون': 'Low-stock threshold',
        'سعر الشراء (دج)': 'Purchase price (DZD)', 'سعر البيع (دج)': 'Sale price (DZD)',
        'حفظ المنتج': 'Save product', 'المخزون': 'Stock', 'مخزون منخفض': 'Low stock',
        'باركود: ': 'Barcode: ', 'الكمية: ': 'Quantity: ', 'شراء: ': 'Buy: ', 'بيع: ': 'Sell: ',
        'التنبيه عند ': 'Alert at ', 'امسح الباركود أو ابحث بالاسم': 'Scan barcode or search by name',
        'الباركود أو اسم المنتج': 'Barcode or product name', 'المنتج': 'Product',
        'سعر الوحدة (دج)': 'Unit price (DZD)', 'الزبون (اختياري)': 'Customer (optional)',
        'المدفوع (دج)': 'Paid (DZD)', 'تسجيل عملية بيع': 'Record sale', 'تسجيل البيع': 'Record sale',
        'سجل المبيعات': 'Sales history', 'متوفر ': 'Available ', 'التكلفة ': 'Cost ', 'ربح ': 'Profit ',
        'مدفوع ': 'Paid ', 'إضافة زبون': 'Add customer', 'الاسم': 'Name', 'حفظ الزبون': 'Save customer',
        'إضافة مورد': 'Add supplier', 'اسم المورد': 'Supplier name', 'حفظ المورد': 'Save supplier',
        'تسجيل دفعة / تسديد دين': 'Record payment / debt settlement', 'نوع الطرف': 'Party type',
        'الطرف': 'Party', 'المبلغ (دج)': 'Amount (DZD)', 'ملاحظة': 'Note', 'حفظ الدفعة': 'Save payment',
        'تسديد للمورد': 'Supplier payment', 'دفعة من زبون': 'Customer payment',
        'تسجيل مشتريات / فاتورة مورد': 'Record purchase / supplier invoice', 'المورد': 'Supplier',
        'المنتج / التفاصيل': 'Product / details', 'تكلفة الوحدة (دج)': 'Unit cost (DZD)',
        'المدفوع': 'Paid', 'حفظ المشتريات': 'Save purchase', 'سجل المشتريات': 'Purchase history',
        'تسجيل مصروف': 'Record expense', 'نوع المصروف': 'Expense type', 'كراء، نقل، كهرباء...': 'Rent, transport, utilities...',
        'حفظ المصروف': 'Save expense', 'سجل المصاريف': 'Expense history', 'حركة الصندوق': 'Cash movements',
        'إيداع / قبض': 'Deposit / received', 'سحب': 'Withdrawal', 'البيان': 'Description',
        'تسجيل حركة': 'Record movement', 'التقارير والأرباح': 'Reports & profit', 'من تاريخ': 'From date',
        'إلى تاريخ': 'To date', 'ربح التصليحات': 'Repair profit', 'ربح المبيعات': 'Sales profit',
        'صافي الربح': 'Net profit', 'إجمالي الأرباح': 'Total profit', 'ملخص الشهر الحالي': 'Current month summary',
        'التصليحات ': 'Repairs ', 'المبيعات ': 'Sales ', 'المصاريف ': 'Expenses ', 'الصافي ': 'Net ',
        'ربح التصليحات = أسعار التصليح المسجلة. ربح المبيعات = (سعر البيع − تكلفة الوحدة) × الكمية. الربح الصافي يخصم المصاريف. أرصدة الديون والمشتريات ظاهرة في تقارير الحسابات.':
            'Repair profit uses recorded repair charges. Sales profit = (sale price − unit cost) × quantity. Net profit subtracts expenses. Debts and purchases are shown in account balances.',
        'اللغة': 'Language', 'لغة التطبيق': 'App language', 'إعدادات الطابعة المتقدمة': 'Advanced printer settings',
        'طباعة وصل التصليح · Bluetooth': 'Repair receipt printing · Bluetooth',
        'اقرن طابعة ESC/POS من إعدادات Bluetooth، ثم اخترها هنا. الوصل يُرسم كصورة عربية حتى تظهر أسماء الزبائن والأعطال بشكل صحيح على طابعة 58 مم.':
            'Pair a Bluetooth printer in Android settings, then select it here. Receipts are rasterized so Arabic names and fault descriptions print with proper shaping.',
        'تحديث الطابعات المقترنة': 'Refresh paired printers', 'طابعة الوصل': 'Receipt printer',
        'بروتوكول الوصل': 'Receipt protocol', 'طابعة الملصقات': 'Label printer',
        'بروتوكول الملصقات': 'Label protocol', 'عرض الورق / الملصق': 'Paper / label width',
        'قياس مخصص': 'Custom size', 'العرض (مم)': 'Width (mm)', 'الارتفاع (مم)': 'Height (mm)',
        'تلقائي (موصى به)': 'Automatic (recommended)', 'ESC/POS — وصل': 'ESC/POS — receipts',
        'ESC/POS — صورة': 'ESC/POS — raster', 'TSPL — XPrinter / TSC': 'TSPL — XPrinter / TSC',
        'ZPL — Zebra': 'ZPL — Zebra', 'EPL — Eltron': 'EPL — Eltron', 'CPCL — طابعات محمولة': 'CPCL — portable printers',
        '58 مم': '58 mm', '80 مم': '80 mm',                 'مثل طابعة الوصل': 'Same as receipt printer', 'اختر طابعة': 'Select printer',
        'اختر الطابعة': 'Select printer', 'اختيار زبون موجود': 'Select an existing customer',
        'مورد': 'Supplier', 'زبون': 'Customer',
        'اختر منتجاً': 'Select a product', 'بيع نقدي / بدون زبون': 'Cash sale / no customer',
        'بدون مورد': 'No supplier', 'اختر الطرف': 'Select a party', 'العربية': 'Arabic',
        'تأكيد التسليم؟': 'Mark this repair as delivered?',
        'تأكيد إتمام التصليح؟': 'Mark this repair as repaired?',
        'أدخل اسم الزبون ونوع الهاتف': 'Enter the customer name and device model',
        'أدخل نوع الهاتف ووصف العطل': 'Enter the device model and fault description',
        'لم تتم إضافة قطع': 'No spare parts added',
        'تسليم الجهاز': 'Device delivery', 'وصل رقم': 'Receipt number',
        'الاتصال الحالي Bluetooth Classic SPP لطابعات مقترنة مسبقاً. Auto يرسل صورة ESC/POS؛ بروتوكولات TSPL/ZPL/EPL/CPCL ترسل أوامر الرسوم النقطية الخاصة بها. يلزم أن تدعم الطابعة لغة الأوامر المختارة وأن تظهر ضمن الأجهزة المقترنة.':
            'Uses Bluetooth Classic SPP with already-paired printers. Automatic sends ESC/POS raster; TSPL/ZPL/EPL/CPCL send each protocol’s raster graphics commands. The printer must support the selected language and be paired in Android settings.',
        'اختبار الوصل عربي / English': 'Test receipt Arabic / English', 'اختبار الملصق عربي / English': 'Test label Arabic / English',
        'النسخ الاحتياطي والاستعادة': 'Backup & restore', 'صدّر ملف JSON واحفظه في مكان آمن. الاستعادة تدمج السجلات الجديدة وتحافظ على السجلات المحلية ذات المعرّفات الموجودة.':
            'Export a JSON file and keep it safe. Restore merges records while retaining local records with matching IDs.',
        'تصدير نسخة JSON': 'Export JSON backup', 'استعادة / دمج نسخة JSON': 'Restore / merge JSON backup',
        'اسم الزبون': 'Customer name', 'نوع الهاتف': 'Device model', 'رمز الجهاز / IMEI': 'Device code / IMEI',
        'وصف العطل': 'Fault description', 'أجرة التصليح': 'Repair fee', 'قطع الغيار': 'Spare parts',
        'موعد التسليم': 'Expected delivery', 'ملاحظات': 'Notes',
        'بيانات التطبيق': 'App data', 'لا توجد تصليحات': 'No repairs', 'لا توجد تصليحات بعد': 'No repairs yet',
        'المخزون فارغ': 'Stock is empty', 'لا توجد مبيعات': 'No sales', 'لا توجد سجلات': 'No records',
        'لا توجد دفعات': 'No payments', 'لا توجد مشتريات': 'No purchases', 'لا توجد مصاريف': 'No expenses',
        'لا توجد حركات يدوية': 'No manual cash movements', 'لا توجد منتجات منخفضة المخزون': 'No low-stock products',
        'لا توجد عمليات': 'No activity', 'الزبون: ': 'Customer: ', 'هاتف عربي': 'Arabic phone',
        'رصيد الدين: ': 'Outstanding: ', 'مبيعات اليوم': 'Today’s sales', 'منتجات المخزون': 'Stock items',
        'التصليحات المفتوحة': 'Open repairs', 'رصيد الصندوق التقديري': 'Estimated cash balance',
        'مقبوضات المبيعات': 'Sales receipts', 'عدد حركات الصندوق': 'Cash movements',
        'مبيعات اليوم': 'Today’s sales', 'استلام ': 'Received ', 'تسليم ': 'Delivery ',
        'التسليم المتوقع ': 'Expected delivery ', 'موعد التسليم المتوقع': 'Expected delivery date',
        'المتبقي ': 'Remaining ', 'حد التنبيه ': 'Alert threshold ', 'مبيعات اليوم': 'Today’s sales',
        'تم إرسال الوصل للطابعة': 'Receipt sent to printer', 'تم إرسال الاختبار للطابعة': 'Test sent to printer',
        'اختر الطابعة أولاً': 'Select a printer first', 'الطباعة تتوفر من تطبيق Android': 'Printing is available in the Android app',
        'اسمح للتطبيق باستعمال Bluetooth ثم حاول مجدداً': 'Allow Bluetooth access, then try again',
        'Bluetooth غير متوفر': 'Bluetooth is unavailable', 'فعّل Bluetooth من إعدادات الهاتف': 'Enable Bluetooth in Android settings',
        'لا توجد طابعات مقترنة': 'No paired printers', 'هذا الباركود مسجل مسبقاً': 'This barcode is already registered',
        'أدخل اسم الزبون ونوع الهاتف': 'Enter the customer name and device model',
        'أدخل اسم المنتج': 'Enter a product name', 'أدخل الاسم': 'Enter a name',
        'تحقق من المنتج والكمية المتوفرة': 'Check the product and available quantity',
        'المبلغ المدفوع أكبر من إجمالي الفاتورة': 'Payment exceeds the invoice total',
        'اختر الطرف وأدخل مبلغاً صحيحاً': 'Select a party and enter a valid amount',
        'أدخل التفاصيل والكمية والتكلفة': 'Enter details, quantity, and cost',
        'أدخل نوع المصروف ومبلغاً صحيحاً': 'Enter an expense type and valid amount',
        'أدخل مبلغاً صحيحاً': 'Enter a valid amount', 'هل تريد حذف هذا السجل؟': 'Delete this record?',
        'شكل الملف غير صحيح': 'Invalid file structure', 'تم دمج النسخة الاحتياطية مع الحفاظ على البيانات المحلية': 'Backup merged; existing local data was preserved',
        'تعذر قراءة ملف النسخة الاحتياطية': 'Could not read the backup file', 'تم التسليم': 'Delivered',
        'الوصل': 'Receipt', 'جهاز': 'Device', 'تغيير الشاشة': 'Screen replacement'
    };

    function translate(value, language) {
        if (language !== 'en') return value;
        return Object.keys(translations).sort((a, b) => b.length - a.length)
            .reduce((text, arabic) => text.replaceAll(arabic, translations[arabic]), value);
    }

    const nativeAlert = window.alert.bind(window);
    const nativeConfirm = window.confirm.bind(window);
    window.alert = (message) => nativeAlert(translate(String(message), settings.language));
    window.confirm = (message) => nativeConfirm(translate(String(message), settings.language));

    function localizeTree() {
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let node;
        while ((node = walker.nextNode())) {
            if (node.parentElement.closest('script,style,[data-preserve-text]')) continue;
            if (node.parentElement.id === 'today') continue;
            if (node.__sourceArabic === undefined) node.__sourceArabic = node.nodeValue;
            node.nodeValue = translate(node.__sourceArabic, settings.language);
        }
        document.querySelectorAll('input[placeholder]').forEach((input) => {
            if (input.__sourceArabicPlaceholder === undefined) input.__sourceArabicPlaceholder = input.placeholder;
            input.placeholder = translate(input.__sourceArabicPlaceholder, settings.language);
        });
        const globalSearch = $('globalSearch');
        if (globalSearch) {
            if (globalSearch.__sourceArabicLabel === undefined) {
                globalSearch.__sourceArabicLabel = globalSearch.getAttribute('aria-label') || '';
            }
            globalSearch.setAttribute('aria-label', translate(globalSearch.__sourceArabicLabel, settings.language));
        }
        const config = HocinBusiness.languageConfig(settings.language);
        document.documentElement.lang = config.language;
        document.documentElement.dir = config.direction;
    }

    function persistSettings() {
        try {
            localStorage.setItem('hocinSettings', JSON.stringify(settings));
        } catch (error) {
            alert(translate('تعذر حفظ إعدادات الطابعة: ' + error.message, settings.language));
        }
    }

    window.changeLanguage = function (language) {
        settings = HocinBusiness.setLanguagePreference(settings, language);
        persistSettings();
        if (window.AndroidPrinter && AndroidPrinter.setLanguage) AndroidPrinter.setLanguage(settings.language);
        localizeTree();
        render();
    };
    window.savePrinterSettings = function () {
        settings = HocinBusiness.normalizeSettings({
            ...settings,
            receiptProtocol: $('receiptProtocol').value,
            labelProtocol: $('labelProtocol').value,
            paperSize: $('paperSize').value,
            customWidthMm: $('customWidth').value,
            customHeightMm: $('customHeight').value,
            receiptPrinter: $('receiptPrinter').value,
            labelPrinter: $('labelPrinter').value
        });
        persistSettings();
    };
    window.toggleCustomSize = function () {
        const custom = $('paperSize').value === 'custom';
        $('customWidthWrap').classList.toggle('hidden', !custom);
        $('customHeightWrap').classList.toggle('hidden', !custom);
    };

    let db;
    try {
        db = HocinBusiness.normalizeDatabase(JSON.parse(localStorage.getItem('hocinDB') || '{}'));
    } catch (error) {
        alert('تعذر قراءة بيانات hocinDB: ' + error.message);
        db = HocinBusiness.normalizeDatabase({});
    }

    function save() {
        try {
            localStorage.setItem('hocinDB', JSON.stringify(db));
            render();
        } catch (error) {
            alert('تعذر حفظ البيانات محلياً: ' + error.message);
        }
    }
    function esc(value) {
        return String(value == null ? '' : value).replace(/[&<>"']/g, (c) =>
            ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    }
    function encodedArg(value) {
        return encodeURIComponent(String(value)).replace(/'/g, '%27');
    }
    function money(value) {
        return HocinBusiness.amount(value).toLocaleString('fr-FR') + (settings.language === 'en' ? ' DZD' : ' دج');
    }
    function item(id, list) { return list.find((entry) => String(entry.id) === String(id)); }
    function notify(arabic) { window.alert(translate(arabic, settings.language)); }
    function printerStatus(result, successMessage) {
        if (result === 'OK') return translate(successMessage, settings.language);
        if (settings.language === 'en') return result;
        const messages = {
            'Bluetooth unavailable': 'Bluetooth غير متوفر',
            'Bluetooth permission missing': 'إذن Bluetooth غير متوفر',
            'Bluetooth is disabled': 'Bluetooth غير مفعّل',
            'Receipt is too large': 'حجم الوصل كبير جداً',
            'Invalid receipt raster': 'صورة الوصل غير صالحة',
            'Print payload is too large': 'بيانات الطباعة كبيرة جداً',
            'Print payload is empty': 'بيانات الطباعة فارغة'
        };
        if (messages[result]) return messages[result];
        if (result.startsWith('Print error:')) return 'خطأ في الطباعة: ' + result.slice('Print error:'.length).trim();
        return result;
    }
    function showPrinterStatus(message) {
        $('printStatus').textContent = message;
        $('printStatus').classList.remove('hidden');
    }
    function entries(target, values, empty) {
        target.innerHTML = values || `<div class="empty">${empty}</div>`;
    }
    function stat(label, value) {
        return `<div class="stat"><span>${label}</span><strong>${value}</strong></div>`;
    }
    function nav() {
        $('nav').addEventListener('click', (event) => {
            const button = event.target.closest('button[data-page]');
            if (!button) return;
            HocinBusiness.navigate(navigationStack, button.dataset.page);
            renderNavigation();
        });
    }

    const navigationStack = HocinBusiness.createNavigationState('home');
    let selectedRepairId = null;
    function renderNavigation() {
        const destination = navigationStack[navigationStack.length - 1] || { page: 'home', screen: 'page' };
        document.querySelectorAll('.nav button').forEach((button) =>
            button.classList.toggle('on', button.dataset.page === destination.page));
        document.querySelectorAll('.page').forEach((page) =>
            page.classList.toggle('on', page.id === destination.page));
        const showDetails = destination.screen === 'repairDetails';
        $('repairEditor').classList.toggle('hidden', showDetails);
        $('repairHistory').classList.toggle('hidden', showDetails);
        $('repairDetails').classList.toggle('hidden', !showDetails);
        const showCustomerProfile = destination.screen === 'customerProfile';
        $('partyManager').classList.toggle('hidden', showCustomerProfile);
        $('customerProfile').classList.toggle('hidden', !showCustomerProfile);
        selectedRepairId = showDetails ? destination.repairId : null;
        if (showDetails) renderRepairDetails(destination.repairId);
        if (showCustomerProfile) renderCustomerProfile(destination.customerKey);
    }

    window.HocinHandleBack = function () {
        if (!HocinBusiness.navigateBack(navigationStack)) return false;
        renderNavigation();
        return true;
    };

    let repairPartsDraft = [];
    window.showRepairStep = function (step) {
        if (step > 1) {
            const existing = $('rCustomerSelect').value;
            if (existing === '__new' && !$('rCustomer').value.trim()) return notify('أدخل اسم الزبون ونوع الهاتف');
            if (!$('rDevice').value.trim() || !$('rFault').value.trim()) return notify('أدخل نوع الهاتف ووصف العطل');
        }
        [1, 2, 3].forEach((number) => {
            $(`repairStep${number}`).classList.toggle('hidden', number !== step);
            document.querySelector(`[data-repair-step="${number}"]`).classList.toggle('on', number === step);
        });
        if (step === 3) updateRepairTotals();
    };
    window.selectRepairCustomer = function () {
        const selected = $('rCustomerSelect').value;
        const isNew = selected === '__new';
        $('rNewCustomer').classList.toggle('hidden', !isNew);
        if (!isNew) {
            const customer = item(selected, db.customers);
            if (customer) { $('rCustomer').value = customer.name; $('rPhone').value = customer.phone || ''; }
        } else {
            $('rCustomer').value = ''; $('rPhone').value = '';
        }
    };
    window.addRepairPart = function () {
        const product = item($('rPartProduct').value, db.stock);
        const qty = Math.floor(HocinBusiness.amount($('rPartQty').value));
        if (!product || qty < 1) return notify('أدخل اسم المنتج');
        const reserved = repairPartsDraft
            .filter((part) => String(part.stockId) === String(product.id))
            .reduce((sum, part) => sum + part.qty, 0);
        if (reserved + qty > HocinBusiness.amount(product.qty)) return notify('تحقق من المنتج والكمية المتوفرة');
        repairPartsDraft.push({
            stockId: product.id, name: product.name, qty,
            unitCost: HocinBusiness.amount(product.buy), unitPrice: 0
        });
        $('rPartQty').value = '1';
        renderRepairDraftParts();
    };
    window.removeRepairPart = function (index) {
        repairPartsDraft.splice(index, 1);
        renderRepairDraftParts();
    };
    function renderRepairDraftParts() {
        $('repairParts').innerHTML = repairPartsDraft.map((part, index) =>
            `<div class="part-row"><span>${esc(part.name)} × ${esc(part.qty)} · ${translate('التكلفة', settings.language)} ${money(part.unitCost * part.qty)}</span><button class="btn small danger" onclick="removeRepairPart(${index})">حذف</button></div>`
        ).join('') || '<div class="empty">لم تتم إضافة قطع</div>';
        updateRepairTotals();
    }
    window.updateRepairTotals = function () {
        const totals = HocinBusiness.repairTotals({
            fee: $('rPrice').value, totalPrice: $('rPrice').value,
            advance: $('rAdvance').value, parts: repairPartsDraft
        });
        if ($('rRemaining')) $('rRemaining').textContent = money(totals.remaining);
        if ($('rPartsTotal')) $('rPartsTotal').textContent = money(totals.partsCost);
        if ($('rGrandTotal')) $('rGrandTotal').textContent = money(totals.total);
        if ($('rFinalBalance')) $('rFinalBalance').textContent = money(totals.remaining);
        return totals;
    };

    window.addRepair = function () {
        const customerSelection = $('rCustomerSelect').value;
        const customer = customerSelection === '__new' ? null : item(customerSelection, db.customers);
        const customerName = customer ? customer.name : $('rCustomer').value.trim();
        const phone = customer ? customer.phone || '' : $('rPhone').value.trim();
        if (!customerName || !$('rDevice').value.trim() || !$('rFault').value.trim()) {
            return notify('أدخل اسم الزبون ونوع الهاتف');
        }
        const totals = updateRepairTotals();
        if (totals.fee < 0 || totals.advance < 0) return notify('أدخل مبلغاً صحيحاً');
        if (totals.advance > totals.total) return notify('المبلغ المدفوع أكبر من إجمالي الفاتورة');
        try {
            HocinBusiness.consumeInventoryParts(db.stock, repairPartsDraft);
        } catch (error) {
            return notify('تحقق من المنتج والكمية المتوفرة');
        }
        let customerId = customer ? customer.id : null;
        if (!customer) {
            customerId = HocinBusiness.makeId();
            db.customers.unshift({ id: customerId, name: customerName, phone, date: today });
        }
        const record = {
            id: HocinBusiness.makeId(), receiptNo: HocinBusiness.nextReceiptNo(db),
            customerId, customer: customerName, phone, device: $('rDevice').value.trim(),
            deviceCode: $('rDeviceCode').value.trim(),
            fault: $('rFault').value.trim(), status: $('rStatus').value,
            price: totals.total, totalPrice: totals.total, fee: totals.total,
            advance: totals.advance, balance: totals.remaining,
            parts: repairPartsDraft.map((part) => ({ ...part })),
            inDate: $('rIn').value || today, outDate: $('rOut').value,
            notes: $('rNotes').value.trim()
        };
        if (HocinBusiness.isRepairCompleted(record)) record.completionDate = today;
        db.repairs.unshift(record);
        repairPartsDraft = [];
        ['rCustomer', 'rPhone', 'rDevice', 'rDeviceCode', 'rFault', 'rNotes'].forEach((id) => $(id).value = '');
        $('rPrice').value = '0'; $('rAdvance').value = '0'; $('rIn').value = today;
        $('rCustomerSelect').value = '__new'; $('rNewCustomer').classList.remove('hidden');
        renderRepairDraftParts(); showRepairStep(1); save();
    };
    window.addStock = function () {
        const record = {
            id: HocinBusiness.makeId(), name: $('sName').value.trim(),
            barcode: $('sBarcode').value.trim(), qty: Math.max(0, HocinBusiness.amount($('sQty').value)),
            minQty: Math.max(0, HocinBusiness.amount($('sMin').value)),
            buy: Math.max(0, HocinBusiness.amount($('sBuy').value)),
            sell: Math.max(0, HocinBusiness.amount($('sSell').value))
        };
        if (!record.name) return alert('أدخل اسم المنتج');
        if (record.barcode && db.stock.some((p) => p.barcode === record.barcode)) return alert('هذا الباركود مسجل مسبقاً');
        db.stock.unshift(record); save(); $('sName').value = ''; $('sBarcode').value = '';
    };
    window.lookupSale = function (query) {
        const product = db.stock.find((p) => p.barcode && p.barcode === query.trim()) ||
            db.stock.find((p) => p.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
        if (product) {
            $('saleProduct').value = String(product.id);
            updateSalePrice();
        }
    };
    window.updateSalePrice = function () {
        const product = item($('saleProduct').value, db.stock);
        if (product) $('salePrice').value = HocinBusiness.amount(product.sell);
    };
    window.addSale = function () {
        const product = item($('saleProduct').value, db.stock);
        const qty = Math.floor(HocinBusiness.amount($('saleQty').value));
        const price = Math.max(0, HocinBusiness.amount($('salePrice').value));
        const paid = Math.max(0, HocinBusiness.amount($('salePaid').value));
        if (!product || qty < 1 || qty > product.qty) return alert('تحقق من المنتج والكمية المتوفرة');
        if (paid > price * qty) return alert('المبلغ المدفوع أكبر من إجمالي الفاتورة');
        const customer = item($('saleCustomer').value, db.customers);
        db.sales.unshift({
            id: HocinBusiness.makeId(), name: product.name, barcode: product.barcode || '',
            productId: product.id, qty, buy: HocinBusiness.amount(product.buy), price,
            customerId: customer ? customer.id : null, customer: customer ? customer.name : '',
            paid, date: today
        });
        product.qty -= qty; save();
    };
    window.addParty = function (list, prefix) {
        const name = $(`${prefix}Name`).value.trim(), phone = $(`${prefix}Phone`).value.trim();
        if (!name) return alert('أدخل الاسم');
        db[list].unshift({ id: HocinBusiness.makeId(), name, phone, date: today });
        $(`${prefix}Name`).value = ''; $(`${prefix}Phone`).value = ''; save();
    };
    window.addPayment = function () {
        const type = $('payType').value, partyId = $('payParty').value;
        const amount = HocinBusiness.amount($('payAmount').value);
        if (!partyId || amount <= 0) return alert('اختر الطرف وأدخل مبلغاً صحيحاً');
        db.payments.unshift({
            id: HocinBusiness.makeId(), partyType: type, partyId,
            amount, note: $('payNote').value.trim(), date: today
        });
        $('payAmount').value = ''; $('payNote').value = ''; save();
    };
    window.addPurchase = function () {
        const name = $('pName').value.trim(), qty = Math.floor(HocinBusiness.amount($('pQty').value));
        const cost = Math.max(0, HocinBusiness.amount($('pCost').value));
        const paid = Math.max(0, HocinBusiness.amount($('pPaid').value));
        if (!name || qty < 1 || cost <= 0) return alert('أدخل التفاصيل والكمية والتكلفة');
        if (paid > qty * cost) return alert('المدفوع أكبر من إجمالي المشتريات');
        const supplier = item($('purchaseSupplier').value, db.suppliers);
        let product = db.stock.find((p) => p.name.toLocaleLowerCase() === name.toLocaleLowerCase());
        if (!product) {
            product = { id: HocinBusiness.makeId(), name, barcode: '', qty: 0, minQty: 2, buy: cost, sell: 0 };
            db.stock.unshift(product);
        }
        product.qty = HocinBusiness.amount(product.qty) + qty;
        product.buy = cost;
        db.purchases.unshift({
            id: HocinBusiness.makeId(), supplierId: supplier ? supplier.id : null,
            supplier: supplier ? supplier.name : '', name, qty, cost, total: qty * cost, paid, date: today
        });
        $('pName').value = ''; $('pQty').value = '1'; $('pPaid').value = '0'; save();
    };
    window.addExpense = function () {
        const name = $('eName').value.trim(), amount = HocinBusiness.amount($('eAmount').value);
        if (!name || amount <= 0) return alert('أدخل نوع المصروف ومبلغاً صحيحاً');
        db.expenses.unshift({ id: HocinBusiness.makeId(), name, amount, note: $('eNote').value.trim(), date: today });
        $('eName').value = ''; $('eAmount').value = ''; $('eNote').value = ''; save();
    };
    window.addCashEntry = function () {
        const amount = HocinBusiness.amount($('cashAmount').value);
        if (amount <= 0) return alert('أدخل مبلغاً صحيحاً');
        db.cashEntries.unshift({
            id: HocinBusiness.makeId(), type: $('cashType').value, amount,
            note: $('cashNote').value.trim(), date: today
        });
        $('cashAmount').value = ''; $('cashNote').value = ''; save();
    };
    window.removeRecord = function (collection, id) {
        if (!confirm('هل تريد حذف هذا السجل؟')) return;
        if (collection === 'repairs') {
            const repair = item(id, db.repairs);
            HocinBusiness.restoreInventoryParts(db.stock, repair && repair.parts);
        }
        db[collection] = db[collection].filter((entry) => String(entry.id) !== String(id));
        save();
    };
    window.populateParties = function () { renderPartySelectors(); };
    window.loadDevices = function () {
        if (!window.AndroidPrinter) return alert('الطباعة تتوفر من تطبيق Android');
        const result = AndroidPrinter.listDevices();
        if (result === 'PERMISSION') return alert('اسمح للتطبيق باستعمال Bluetooth ثم حاول مجدداً');
        if (result === 'NO_BLUETOOTH') return alert('Bluetooth غير متوفر');
        if (result === 'BLUETOOTH_DISABLED') return alert('فعّل Bluetooth من إعدادات الهاتف');
        ['receiptPrinter', 'labelPrinter'].forEach((id) => {
            const select = $(id), previous = id === 'receiptPrinter' ? settings.receiptPrinter : settings.labelPrinter;
            select.innerHTML = id === 'labelPrinter'
                ? '<option value="">مثل طابعة الوصل</option>'
                : '<option value="">اختر الطابعة</option>';
            result.split('\n').filter(Boolean).forEach((line) => {
                const [name, address] = line.split('|'), option = document.createElement('option');
                option.value = address; option.textContent = `${name} (${address})`; select.appendChild(option);
            });
            select.value = previous;
        });
        if (!result) alert('لا توجد طابعات مقترنة');
        savePrinterSettings();
        localizeTree();
    };
    function paperWidth(protocol) {
        if (settings.paperSize === 'custom') return Math.round(settings.customWidthMm * 8);
        if (protocol !== 'escpos' && protocol !== 'auto') return Number(settings.paperSize) * 8;
        return settings.paperSize === '80' ? 576 : 384;
    }
    function drawRaster(rows, protocol, label) {
        const actualProtocol = protocol === 'auto' ? 'escpos' : protocol;
        const width = paperWidth(actualProtocol);
        const height = label ? Math.round(settings.customHeightMm * 8) : rows.length * 31 + 16;
        const canvas = document.createElement('canvas');
        canvas.width = width; canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, width, height);
        ctx.fillStyle = '#000'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        if (label) {
            const layout = HocinBusiness.fitLabelLayout(rows, width, height, (text, fontSize) => {
                ctx.font = `bold ${fontSize}px Arial, Tahoma, sans-serif`;
                return ctx.measureText(text).width;
            });
            layout.rows.forEach((row) => {
                ctx.font = `bold ${row.fontSize}px Arial, Tahoma, sans-serif`;
                ctx.direction = row.direction === 'auto'
                    ? (/[\u0600-\u06ff]/.test(row.text) ? 'rtl' : 'ltr')
                    : row.direction;
                row.lines.forEach((line, lineIndex) => {
                    ctx.fillText(line, width / 2,
                        row.y + (lineIndex + 0.5) * (row.height / row.lines.length), row.width);
                });
            });
        } else {
            rows.forEach((row, index) => {
                ctx.font = `${row.bold ? 'bold ' : ''}19px Arial, Tahoma, sans-serif`;
                ctx.direction = row.direction || (settings.language === 'ar' ? 'rtl' : 'ltr');
                ctx.fillText(row.text, width / 2, 8 + index * 31 + 15, width - 12);
            });
        }
        const pixels = ctx.getImageData(0, 0, width, height);
        const paperWidthMm = settings.paperSize === 'custom' ? settings.customWidthMm : Number(settings.paperSize);
        const raster = HocinBusiness.labelProtocolBytes(actualProtocol, width, height, pixels.data, paperWidthMm);
        let bytes = raster;
        if (actualProtocol === 'escpos') {
            const footer = label ? [0x0a, 0x0a] : [0x0a, 0x0a, 0x0a, 0x1d, 0x56, 0x00];
            bytes = Uint8Array.from([0x1b, 0x40, ...raster, ...footer]);
        }
        return HocinBusiness.bytesToBase64(bytes);
    }
    function printRaster(address, protocol, rows, label) {
        if (!address) return translate('اختر الطابعة أولاً', settings.language);
        if (!window.AndroidPrinter || !AndroidPrinter.printRaw) return translate('دعم الطباعة غير متاح في هذا الإصدار', settings.language);
        const payload = drawRaster(rows, protocol, label);
        return AndroidPrinter.printRaw(address, payload);
    }
    window.viewRepairDetails = function (id) {
        if (!HocinBusiness.findRepair(db, id)) {
            HocinBusiness.navigate(navigationStack, { page: 'repairs', screen: 'repairDetails', repairId: id });
            renderNavigation();
            return;
        }
        HocinBusiness.navigate(navigationStack, { page: 'repairs', screen: 'repairDetails', repairId: id });
        renderNavigation();
    };
    function renderRepairDetails(id) {
        const repair = HocinBusiness.findRepair(db, id);
        if (!repair) {
            showRepairNotFound();
            return;
        }
        const totals = HocinBusiness.repairTotals(repair);
        $('repairDetailBody').innerHTML = `<div class="detail-grid">
            ${detailCell('رقم الوصل', repair.receiptNo)}
            ${detailCell('اسم الزبون', repair.customer)}
            ${detailCell('رقم الهاتف', repair.phone || '-')}
            ${detailCell('نوع الهاتف', repair.device)}
            ${detailCell('رمز الجهاز / IMEI', repair.deviceCode || '-')}
            ${detailCell('وصف العطل', repair.fault)}
            ${detailCell('تاريخ الاستلام', repair.inDate || '-')}
            ${detailCell('إجمالي سعر الزبون', money(totals.total))}
            ${detailCell('التسبيق', money(totals.advance))}
            ${detailCell('المتبقي', money(totals.remaining))}
            ${detailCell('تكلفة قطع الغيار', money(totals.partsCost))}
            ${detailCell('الحالة', translate(repair.status || 'قيد الانتظار', settings.language))}
            ${HocinBusiness.isRepairCompleted(repair) ? detailCell('تاريخ إتمام التصليح', HocinBusiness.repairCompletionDate(repair) || '-') : ''}
            ${detailCell('موعد التسليم', repair.outDate || '-')}
            ${detailCell('قطع الغيار', (repair.parts || []).map((p) => `${esc(p.name)} × ${esc(p.qty || 1)} (${translate('التكلفة', settings.language)} ${money(HocinBusiness.amount(p.unitCost == null ? p.cost : p.unitCost) * (p.qty || 1))})`).join('، ') || '-')}
            ${detailCell('ملاحظات', repair.notes || '-')}
        </div><div class="actions"><button class="btn primary" onclick="printRepair('${esc(repair.id)}')">طباعة الوصل</button><button class="btn" onclick="printDeviceLabel('${esc(repair.id)}')">طباعة ملصق الجهاز</button>${HocinBusiness.isRepairCompleted(repair) ? '' : `<button class="btn" onclick="markRepairRepaired('${esc(repair.id)}')">إتمام التصليح</button>`}${repair.status === 'تم التسليم' ? '' : `<button class="btn" onclick="markRepairDelivered('${esc(repair.id)}')">تأكيد التسليم</button>`}</div>`;
        localizeTree();
    };
    function showRepairNotFound() {
        $('repairDetailBody').innerHTML = `<div class="empty">${translate('تفاصيل التصليح غير متاحة', settings.language)}</div>`;
        localizeTree();
    }
    function detailCell(label, value) {
        return `<div class="detail-cell"><span>${esc(label)}</span><b dir="auto" data-preserve-text>${esc(value == null ? '' : value)}</b></div>`;
    }
    window.closeRepairDetails = function () {
        window.HocinHandleBack();
    };
    window.markRepairDelivered = function (id) {
        const repair = HocinBusiness.findRepair(db, id);
        if (!repair || !confirm(translate('تأكيد التسليم', settings.language) + '؟')) return;
        repair.status = 'تم التسليم';
        repair.deliveredDate = today;
        if (!repair.completionDate) repair.completionDate = today;
        save();
    };
    window.markRepairRepaired = function (id) {
        const repair = HocinBusiness.findRepair(db, id);
        if (!repair) return;
        if (HocinBusiness.completeRepair(repair, today)) save();
    };
    window.setRepairWaiting = function (id) {
        const repair = HocinBusiness.findRepair(db, id);
        if (HocinBusiness.setRepairWaiting(repair)) save();
    };
    window.printRepair = function (id) {
        const repair = item(id, db.repairs);
        if (!repair) return;
        const protocol = settings.receiptProtocol;
        const rows = HocinBusiness.repairReceiptRows(repair, settings.language === 'en' ? 'DZD' : 'دج', settings.language);
        const result = printRaster(settings.receiptPrinter, protocol, rows, false);
        showPrinterStatus(printerStatus(result, 'تم إرسال الوصل للطابعة'));
    };
    window.printDeviceLabel = function (id) {
        const repair = HocinBusiness.findRepair(db, id);
        if (!repair) return;
        const address = settings.labelPrinter || settings.receiptPrinter;
        const rows = HocinBusiness.repairLabelRows(repair, settings.language).map((text, index) => ({
            text, bold: true, direction: index === 0 ? 'ltr' : 'auto'
        }));
        let result;
        try {
            result = printRaster(address, settings.labelProtocol, rows, true);
        } catch (error) {
            if (!(error instanceof RangeError)) throw error;
            result = translate('الملصق أصغر من أن يستوعب النص كاملاً؛ زِد ارتفاعه من إعدادات الطابعة', settings.language);
        }
        showPrinterStatus(printerStatus(result, 'تم إرسال الوصل للطابعة'));
    };
    window.testPrint = function () {
        const fake = {
            receiptNo: 'REP-00001', customer: 'محمد بن أحمد / Alex Smith',
            phone: '0550000000', device: 'Samsung A12 / هاتف سامسونج', deviceCode: 'IMEI-TEST',
            fault: 'تغيير الشاشة / Screen replacement', inDate: today,
            fee: 2500, advance: 500, parts: [{ name: 'شاشة / Display', price: 1000 }]
        };
        const result = printRaster(settings.receiptPrinter, settings.receiptProtocol,
            HocinBusiness.repairReceiptRows(fake, settings.language === 'en' ? 'DZD' : 'دج', settings.language), false);
        showPrinterStatus(printerStatus(result, 'تم إرسال الاختبار للطابعة'));
    };
    window.testLabelPrint = function () {
        const rows = HocinBusiness.repairLabelRows({
            receiptNo: 'REP-00001', customer: 'محمد بن أحمد / Alex Smith',
            fault: 'تغيير الشاشة / Screen replacement', fee: 3500
        }, settings.language).map((text, index) => ({ text, bold: true, direction: index === 0 ? 'ltr' : 'auto' }));
        const result = printRaster(settings.labelPrinter || settings.receiptPrinter, settings.labelProtocol, rows, true);
        showPrinterStatus(printerStatus(result, 'تم إرسال الاختبار للطابعة'));
    };
    window.exportData = function () {
        const data = JSON.stringify(HocinBusiness.createBackup(db, settings), null, 2);
        if (window.AndroidPrinter && AndroidPrinter.exportBackup) return AndroidPrinter.exportBackup(data);
        const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
        const link = document.createElement('a'); link.href = url; link.download = 'HOCIN-TELECOM-backup.json'; link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    };
    window.importData = function (event) {
        const file = event.target.files && event.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            try {
                const incoming = JSON.parse(reader.result);
                if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) throw new Error('شكل الملف غير صحيح');
                const restored = HocinBusiness.restoreBackup(db, settings, incoming);
                db = restored.db;
                settings = restored.settings;
                persistSettings();
                if (window.AndroidPrinter && AndroidPrinter.setLanguage) AndroidPrinter.setLanguage(settings.language);
                save();
                alert('تم دمج النسخة الاحتياطية مع الحفاظ على البيانات المحلية');
            } catch (error) {
                alert('تعذر استيراد النسخة: ' + error.message);
            }
            event.target.value = '';
        };
        reader.onerror = () => alert('تعذر قراءة ملف النسخة الاحتياطية');
        reader.readAsText(file);
    };

    function renderRepairList() {
        entries($('repairList'), db.repairs.map((r) =>
            `<div class="entry"><div class="row"><strong>${esc(r.receiptNo)} · ${esc(r.customer)} — ${esc(r.device)}</strong><span class="pill">${esc(r.status || 'قيد الانتظار')}</span></div><div class="muted">${esc(r.phone)} · ${esc(r.fault)} · ${money(HocinBusiness.repairTotals(r).total)} · المتبقي: ${money(HocinBusiness.repairTotals(r).remaining)}</div><div class="muted">تاريخ الاستلام: ${esc(r.inDate || '-')} · موعد التسليم المتوقع: ${esc(r.outDate || '-')} ${HocinBusiness.isRepairCompleted(r) ? `· تاريخ إتمام التصليح: ${esc(HocinBusiness.repairCompletionDate(r) || '-')}` : ''}</div><div class="actions"><button class="btn small" onclick="viewRepairDetails('${esc(r.id)}')">عرض التفاصيل</button>${HocinBusiness.isRepairCompleted(r) ? '' : `<button class="btn small" onclick="setRepairWaiting('${esc(r.id)}')">الهاتف في الانتظار</button><button class="btn small primary" onclick="markRepairRepaired('${esc(r.id)}')">تم التصليح</button>`}<button class="btn small" onclick="printRepair('${esc(r.id)}')">طباعة الوصل</button><button class="btn small" onclick="printDeviceLabel('${esc(r.id)}')">طباعة ملصق الجهاز</button><button class="btn small danger" onclick="removeRecord('repairs','${esc(r.id)}')">حذف</button></div></div>`
        ).join(''), 'لا توجد تصليحات');
    }
    function renderRepairCustomerSelector() {
        const select = $('rCustomerSelect'), previous = select.value || '__new';
        select.innerHTML = `<option value="__new">${translate('زبون جديد', settings.language)}</option>` +
            db.customers.map((customer) =>
                `<option value="${esc(customer.id)}">${esc(customer.name)}${customer.phone ? ' · ' + esc(customer.phone) : ''}</option>`
            ).join('');
        select.value = item(previous, db.customers) ? previous : '__new';
        const isNew = select.value === '__new';
        $('rNewCustomer').classList.toggle('hidden', !isNew);
        if (!isNew) {
            const customer = item(select.value, db.customers);
            if (customer) { $('rCustomer').value = customer.name; $('rPhone').value = customer.phone || ''; }
        }
    }
    window.searchCustomers = function (query) {
        const term = String(query || '').trim();
        const globalInput = $('globalSearch');
        if (document.activeElement !== globalInput) globalInput.value = term;
        const resultBox = $('globalSearchResults');
        if (!term) {
            resultBox.innerHTML = '';
            resultBox.classList.add('hidden');
            return;
        }
        const result = HocinBusiness.searchCustomerDirectory(db, term);
        const customersHtml = result.customers.map((customer) =>
            `<div class="entry"><div class="row"><strong dir="auto" data-preserve-text>${esc(customer.name || translate('الزبون غير موجود', settings.language))}</strong><button class="btn small primary" onclick="openCustomerProfile('${encodedArg(customer.key)}')">عرض ملف الزبون</button></div><div class="muted"><span dir="auto" data-preserve-text>${esc(customer.phone || '-')}</span> · ${translate('عدد التصليحات: ')}${customer.repairs.length}</div></div>`
        ).join('');
        const repairsHtml = result.repairs.map((repair) => {
            const profile = result.customers.find((customer) => customer.repairs.includes(repair));
            const totals = HocinBusiness.repairTotals(repair);
            return `<div class="entry"><div class="row"><strong dir="auto" data-preserve-text>${esc(repair.receiptNo || '')} · ${esc(repair.customer || '')}</strong><button class="btn small" onclick="viewRepairDetails('${esc(repair.id)}')">فتح تفاصيل التصليح</button></div><div class="muted"><span dir="auto" data-preserve-text>${esc(repair.device || '-')} · ${esc(repair.fault || '-')}</span> · ${money(totals.total)}${profile ? ` · <button class="btn small" onclick="openCustomerProfile('${encodedArg(profile.key)}')">عرض ملف الزبون</button>` : ''}</div></div>`;
        }).join('');
        const html = `${customersHtml ? `<h3>${translate('الزبائن المطابقون')}</h3>${customersHtml}` : ''}${repairsHtml ? `<h3>${translate('التصليحات المطابقة')}</h3>${repairsHtml}` : ''}`;
        resultBox.innerHTML = html || `<div class="empty">${translate('لا توجد نتائج')}</div>`;
        resultBox.classList.remove('hidden');
        localizeTree();
    };
    window.openCustomerProfile = function (key) {
        HocinBusiness.navigate(navigationStack, {
            page: 'parties', screen: 'customerProfile', customerKey: decodeURIComponent(key)
        });
        $('globalSearchResults').classList.add('hidden');
        renderNavigation();
    };
    window.closeCustomerProfile = function () {
        window.HocinHandleBack();
    };
    function renderCustomerProfile(key) {
        const profile = HocinBusiness.customerProfile(db, key);
        if (!profile) {
            $('customerProfileBody').innerHTML = `<div class="empty">${translate('الزبون غير موجود')}</div>`;
            localizeTree();
            return;
        }
        const history = profile.repairs.map((repair) => {
            const totals = HocinBusiness.repairTotals(repair);
            const completion = repair.completionDate || repair.deliveredDate || '';
            return `<div class="detail-cell customer-history-item"><div class="row"><strong data-preserve-text>${esc(repair.receiptNo || '')}</strong><button class="btn small primary" onclick="viewRepairDetails('${esc(repair.id)}')">فتح تفاصيل التصليح</button></div><div class="detail-grid"><div class="detail-cell"><span>${translate('نوع الهاتف')}</span><b data-preserve-text>${esc(repair.device || '-')}</b></div><div class="detail-cell"><span>${translate('رمز الجهاز / IMEI')}</span><b data-preserve-text>${esc(repair.deviceCode || '-')}</b></div><div class="detail-cell"><span>${translate('وصف العطل')}</span><b data-preserve-text>${esc(repair.fault || '-')}</b></div><div class="detail-cell"><span>${translate('تاريخ الاستلام')}</span><b data-preserve-text>${esc(repair.inDate || '-')}</b></div><div class="detail-cell"><span>${translate('موعد التسليم المتوقع')}</span><b data-preserve-text>${esc(repair.outDate || '-')}</b></div><div class="detail-cell"><span>${translate('تاريخ إتمام التصليح')}</span><b data-preserve-text>${esc(completion || repair.deliveredDate || '-')}</b></div><div class="detail-cell"><span>${translate('الحالة')}</span><b data-preserve-text>${esc(translate(repair.status || 'قيد الانتظار', settings.language))}</b></div><div class="detail-cell"><span>${translate('إجمالي السعر')}</span><b>${money(totals.total)}</b></div><div class="detail-cell"><span>${translate('التسبيق')}</span><b>${money(totals.advance)}</b></div><div class="detail-cell"><span>${translate('المتبقي')}</span><b>${money(totals.remaining)}</b></div></div></div>`;
        }).join('');
        $('customerProfileBody').innerHTML = `<div><h3 dir="auto" data-preserve-text>${esc(profile.name || '')}</h3><div dir="auto" data-preserve-text>${esc(profile.phone || '-')}</div><p>${translate('سجل التصليحات الكامل')} · ${translate('عدد التصليحات: ')}${profile.repairs.length}</p></div>${history || `<div class="empty">${translate('لا توجد تصليحات لهذا الزبون')}</div>`}`;
        localizeTree();
    }
    function renderStock() {
        entries($('stockList'), db.stock.map((p) =>
            `<div class="entry"><div class="row"><strong>${esc(p.name)}</strong>${p.qty <= p.minQty ? '<span class="pill" style="background:#fff1df;color:#805c16">مخزون منخفض</span>' : ''}</div><div class="muted">باركود: ${esc(p.barcode || '-')} · الكمية: ${esc(p.qty)} · شراء: ${money(p.buy)} · بيع: ${money(p.sell)} · التنبيه عند ${esc(p.minQty)}</div><button class="btn small danger" onclick="removeRecord('stock','${esc(p.id)}')">حذف</button></div>`
        ).join(''), 'المخزون فارغ');
    }
    function renderPartySelectors() {
        $('saleCustomer').innerHTML = '<option value="">بيع نقدي / بدون زبون</option>' +
            db.customers.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
        $('purchaseSupplier').innerHTML = '<option value="">بدون مورد</option>' +
            db.suppliers.map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('');
        const list = $('payType').value === 'supplier' ? db.suppliers : db.customers;
        $('payParty').innerHTML = '<option value="">اختر الطرف</option>' +
            list.map((p) => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('');
    }
    function renderSales() {
        $('saleProduct').innerHTML = '<option value="">اختر منتجاً</option>' + db.stock
            .map((p) => `<option value="${esc(p.id)}">${esc(p.name)} (متوفر ${esc(p.qty)})</option>`).join('');
        entries($('salesList'), db.sales.map((s) =>
            `<div class="entry"><div class="row"><strong>${esc(s.name)}</strong><span class="amount">${money(s.qty * s.price)}</span></div><div class="muted">${esc(s.qty)} × ${money(s.price)} · التكلفة ${money(s.buy)} · ربح ${money((s.price - s.buy) * s.qty)} · مدفوع ${money(s.paid)} · ${esc(s.date)}</div>${s.customer ? `<div class="muted">الزبون: ${esc(s.customer)}</div>` : ''}</div>`
        ).join(''), 'لا توجد مبيعات');
    }
    function renderParties() {
        ['customers', 'suppliers'].forEach((type) => {
            const isCustomer = type === 'customers', label = isCustomer ? 'customer' : 'supplier';
            entries($(isCustomer ? 'customerList' : 'supplierList'), db[type].map((p) =>
                `<div class="entry"><strong>${esc(p.name)}</strong><div class="muted">${esc(p.phone || '-')} · رصيد الدين: ${money(HocinBusiness.partyBalance(db, label, p.id))}</div></div>`
            ).join(''), 'لا توجد سجلات');
        });
        entries($('paymentList'), db.payments.map((p) =>
            `<div class="entry"><strong>${p.partyType === 'supplier' ? 'تسديد للمورد' : 'دفعة من زبون'} · ${money(p.amount)}</strong><div class="muted">${esc(p.note)} · ${esc(p.date)}</div></div>`
        ).join(''), 'لا توجد دفعات');
        renderPartySelectors();
    }
    function renderPurchases() {
        entries($('purchaseList'), db.purchases.map((p) =>
            `<div class="entry"><div class="row"><strong>${esc(p.name)}</strong><span>${money(p.total)}</span></div><div class="muted">${esc(p.qty)} × ${money(p.cost)} · المورد ${esc(p.supplier || '-')} · مدفوع ${money(p.paid)} · ${esc(p.date)}</div></div>`
        ).join(''), 'لا توجد مشتريات');
    }
    function renderExpenses() {
        entries($('expenseList'), db.expenses.map((e) =>
            `<div class="entry"><div class="row"><strong>${esc(e.name)}</strong><span>${money(e.amount)}</span></div><div class="muted">${esc(e.note)} · ${esc(e.date)}</div></div>`
        ).join(''), 'لا توجد مصاريف');
    }
    function cashBalance() {
        const sales = db.sales.reduce((sum, s) => sum + HocinBusiness.amount(s.paid), 0);
        const repairs = db.repairs.reduce((sum, repair) => {
            const totals = HocinBusiness.repairTotals(repair);
            return sum + totals.advance;
        }, 0);
        const received = db.payments.filter((p) => p.partyType === 'customer')
            .reduce((sum, p) => sum + HocinBusiness.amount(p.amount), 0);
        const paid = db.purchases.reduce((sum, p) => sum + HocinBusiness.amount(p.paid), 0);
        const supplierPayments = db.payments.filter((p) => p.partyType === 'supplier')
            .reduce((sum, p) => sum + HocinBusiness.amount(p.amount), 0);
        const expenses = db.expenses.reduce((sum, e) => sum + HocinBusiness.amount(e.amount), 0);
        const entriesTotal = db.cashEntries.reduce((sum, e) =>
            sum + (e.type === 'in' ? 1 : -1) * HocinBusiness.amount(e.amount), 0);
        return sales + repairs + received - paid - supplierPayments - expenses + entriesTotal;
    }
    function renderCash() {
        $('cashStats').innerHTML = stat('رصيد الصندوق التقديري', money(cashBalance())) +
            stat('مقبوضات المبيعات', money(db.sales.reduce((s, x) => s + HocinBusiness.amount(x.paid), 0))) +
            stat('المصاريف', money(db.expenses.reduce((s, x) => s + HocinBusiness.amount(x.amount), 0))) +
            stat('عدد حركات الصندوق', db.cashEntries.length);
        entries($('cashList'), db.cashEntries.map((e) =>
            `<div class="entry"><div class="row"><strong>${e.type === 'in' ? 'إيداع / قبض' : 'سحب'} · ${money(e.amount)}</strong><span>${esc(e.date)}</span></div><div class="muted">${esc(e.note)}</div></div>`
        ).join(''), 'لا توجد حركات يدوية');
    }
    function renderReports() {
        const periodType = $('reportPeriodType').value;
        const period = periodType === 'month' ? $('reportMonth').value : $('reportYear').value;
        if ((periodType === 'month' && !/^\d{4}-\d{2}$/.test(period)) ||
            (periodType === 'year' && !/^\d{4}$/.test(period))) {
            $('reportStats').innerHTML = `<div class="empty">${translate('اختر فترة صالحة', settings.language)}</div>`;
            return;
        }
        const range = HocinBusiness.periodBounds(periodType, period);
        $('reportMonthWrap').classList.toggle('hidden', periodType !== 'month');
        $('reportYearWrap').classList.toggle('hidden', periodType !== 'year');
        const totals = HocinBusiness.profitSummary(db, range.from, range.to);
        $('reportStats').innerHTML = stat('إيرادات التصليحات', money(totals.repairRevenue)) +
            stat('رأس مال قطع الغيار', money(totals.sparePartCost)) +
            stat('صافي ربح التصليحات', money(totals.repairProfit)) +
            stat('إيرادات المبيعات', money(totals.salesRevenue)) +
            stat('تكلفة المنتجات المباعة', money(totals.salesCost)) +
            stat('ربح المبيعات', money(totals.salesProfit)) +
            stat('المصاريف', money(totals.expenses)) +
            stat('إجمالي صافي الربح', money(totals.totalProfit));
    }
    function renderHome() {
        const current = HocinBusiness.profitSummary(db);
        $('homeStats').innerHTML = stat('التصليحات المفتوحة', db.repairs.filter((r) => !HocinBusiness.isRepairCompleted(r)).length) +
            stat('منتجات المخزون', db.stock.length) + stat('مبيعات اليوم', money(db.sales.filter((s) => s.date === today).reduce((a, s) => a + s.price * s.qty, 0))) +
            stat('صافي الربح', money(current.totalProfit));
        const low = HocinBusiness.lowStockItems(db);
        entries($('homeAlerts'), low.map((p) => `<div class="entry"><strong>${esc(p.name)}</strong><div class="muted">المتبقي ${esc(p.qty)} · حد التنبيه ${esc(p.minQty)}</div></div>`).join(''), 'لا توجد منتجات منخفضة المخزون');
        entries($('homeRepairs'), db.repairs.slice(0, 5).map((r) =>
            `<div class="entry"><div class="row"><strong>${esc(r.customer)} — ${esc(r.device)}</strong><span class="pill">${esc(r.status)}</span></div><div class="muted">${esc(r.fault)} · التسليم المتوقع ${esc(r.outDate || '-')}</div></div>`
        ).join(''), 'لا توجد تصليحات');
        const activity = db.sales.slice(0, 4).map((s) => `<div class="entry">بيع · ${esc(s.name)} · ${money(s.price * s.qty)} · ${esc(s.date)}</div>`).join('');
        entries($('homeActivity'), activity, 'لا توجد عمليات');
    }
    function applyPrinterSettings() {
        $('languageSelector').value = settings.language;
        $('receiptProtocol').value = settings.receiptProtocol;
        $('labelProtocol').value = settings.labelProtocol;
        $('paperSize').value = settings.paperSize;
        $('customWidth').value = settings.customWidthMm;
        $('customHeight').value = settings.customHeightMm;
        [['receiptPrinter', settings.receiptPrinter], ['labelPrinter', settings.labelPrinter]].forEach(([id, address]) => {
            const select = $(id);
            if (address && !Array.from(select.options).some((option) => option.value === address)) {
                const option = document.createElement('option');
                option.value = address; option.textContent = `Saved: ${address}`; select.appendChild(option);
            }
            select.value = address;
        });
        toggleCustomSize();
    }
    function render() {
        renderRepairList(); renderStock(); renderSales(); renderParties();
        renderRepairCustomerSelector();
        $('rPartProduct').innerHTML = '<option value="">اختر قطعة من المخزون</option>' +
            db.stock.filter((p) => HocinBusiness.amount(p.qty) > 0)
                .map((p) => `<option value="${esc(p.id)}">${esc(p.name)} · ${translate('المتوفر', settings.language)} ${esc(p.qty)} · ${translate('التكلفة', settings.language)} ${money(p.buy)}</option>`)
                .join('');
        renderPurchases(); renderExpenses(); renderCash(); renderReports(); renderHome();
        $('dbInfo').textContent = `الإصدار ${db.version} · التصليحات ${db.repairs.length} · المنتجات ${db.stock.length} · المبيعات ${db.sales.length}`;
        $('today').textContent = new Date().toLocaleDateString(settings.language === 'en' ? 'en-US' : 'ar-DZ', { dateStyle: 'full' });
        applyPrinterSettings();
        localizeTree();
        renderNavigation();
    }
    $('rIn').value = today;
    $('reportMonth').value = today.slice(0, 7);
    $('reportYear').value = today.slice(0, 4);
    $('rCustomerSelect').value = '__new';
    if (window.AndroidPrinter && AndroidPrinter.setLanguage) AndroidPrinter.setLanguage(settings.language);
    nav(); render();
})();
