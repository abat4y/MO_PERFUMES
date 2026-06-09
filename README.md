# نظام محاسبة محل العطور 🌸

**Laravel 11 + POS + Barcode**

---

## متطلبات التشغيل

- PHP 8.2+
- MySQL 8.0+ أو MariaDB 10.6+
- Composer 2.x
- Node.js 18+ (للواجهة الأمامية)

---

## تثبيت المشروع

```bash
# 1. إنشاء مشروع Laravel جديد
composer create-project laravel/laravel perfume-pos
cd perfume-pos

# 2. نسخ ملفات المشروع إلى المجلد

# 3. تثبيت المكتبات المطلوبة
composer require laravel/sanctum              # المصادقة عبر API
composer require picqer/php-barcode-generator # توليد الباركود
composer require milon/barcode                # QR Code
composer require barryvdh/laravel-dompdf     # طباعة PDF للفواتير
composer require spatie/laravel-permission    # صلاحيات المستخدمين

# 4. إعداد ملف .env
cp .env.example .env
php artisan key:generate

# 5. إعداد قاعدة البيانات في .env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=perfume_pos
DB_USERNAME=root
DB_PASSWORD=your_password

# 6. تشغيل الـ migrations والـ seeder
php artisan migrate
php artisan db:seed --class=InitialDataSeeder

# 7. تشغيل الخادم
php artisan serve
```

---

## هيكل المشروع

```
app/
├── Models/
│   ├── Product.php          ← المنتجات مع الباركود
│   ├── ProductBarcode.php   ← باركودات متعددة للمنتج
│   ├── Sale.php             ← فواتير البيع
│   ├── SaleItem.php         ← تفاصيل الفواتير
│   ├── SalePayment.php      ← طرق الدفع (نقدي/انستاباي/...)
│   ├── Purchase.php         ← المشتريات
│   ├── Inventory.php        ← رصيد المخزون
│   ├── Customer.php         ← العملاء
│   ├── Supplier.php         ← الموردون
│   ├── CashTransaction.php  ← الخزنة
│   └── AccountLedger.php    ← دفتر الأستاذ
│
├── Services/
│   ├── SaleService.php      ← منطق البيع والكاشير
│   ├── BarcodeService.php   ← توليد وطباعة الباركود
│   └── ReportService.php    ← التقارير المالية
│
└── Http/Controllers/
    ├── POS/POSController.php ← شاشة الكاشير
    └── Api/...               ← باقي الـ APIs
```

---

## نقاط API الرئيسية

### كاشير

| Method | Endpoint                    | الوظيفة                |
| ------ | --------------------------- | ---------------------- |
| GET    | `/api/pos/search?q=BARCODE` | بحث بالباركود أو الاسم |
| POST   | `/api/pos/checkout`         | إتمام عملية البيع      |
| GET    | `/api/pos/receipt/{id}`     | إيصال الفاتورة         |

### مثال: إتمام بيع كاشير

```json
POST /api/pos/checkout
{
  "branch_id": 1,
  "customer_id": null,
  "type": "pos",
  "items": [
    { "product_id": 5, "quantity": 1, "unit_price": 150, "discount_pct": 0 },
    { "product_id": 12, "quantity": 2, "unit_price": 75, "discount_pct": 10 }
  ],
  "payments": [
    { "method": "cash", "amount": 300, "currency_id": 1 }
  ]
}
```

### رد الكاشير

```json
{
    "success": true,
    "invoice_no": "INV-1-000123",
    "total": 285.0,
    "paid": 300.0,
    "change": 15.0,
    "remaining": 0
}
```

---

## الباركود

```php
// توليد باركود لمنتج
$barcodeService = app(BarcodeService::class);
$barcode = $barcodeService->generateEAN13($product->id);
$barcodeService->assignToProduct($product, $barcode);

// طباعة ملصقات (HTML جاهز للطابعة الحرارية)
$html = $barcodeService->printLabel($product, copies: 10);
```

---

## التقارير

```bash
GET /api/reports/summary?from=2025-01-01&to=2025-01-31&branch_id=1
GET /api/reports/daily-cashier?branch_id=1&date=2025-01-15
GET /api/reports/stock?branch_id=1
GET /api/reports/customer/42?from=2025-01-01&to=2025-01-31
```

---

## الفروع والصلاحيات

| الدور        | الصلاحيات              |
| ------------ | ---------------------- |
| `admin`      | كل شيء                 |
| `cashier`    | كاشير فرعه فقط         |
| `accountant` | تقارير + مشتريات + ذمم |
| `warehouse`  | مخزون فقط              |

---

## خريطة التطوير المقترحة

### المرحلة 1 (أسبوعان): الأساسيات

- [ ] إعداد المشروع وقاعدة البيانات
- [ ] نماذج المنتجات والمخزون
- [ ] استيراد البيانات من Excel الحالي

### المرحلة 2 (أسبوعان): المحاسبة

- [ ] المشتريات وحسابات الموردين
- [ ] حسابات العملاء والذمم
- [ ] الخزنة متعددة العملات

### المرحلة 3 (أسبوعان): الكاشير

- [ ] شاشة الكاشير (React أو Livewire)
- [ ] ماسح الباركود (كاميرا أو قارئ USB)
- [ ] طباعة الفواتير والإيصالات

### المرحلة 4 (أسبوع): التقارير

- [ ] لوحة تحكم مدير
- [ ] تقارير الأرباح والخسائر
- [ ] تقرير المخزون والتنبيهات
