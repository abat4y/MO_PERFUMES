<?php

namespace App\Services;

use App\Models\Product;
use App\Models\ProductBarcode;
use Illuminate\Support\Str;

/**
 * خدمة الباركود
 * تعتمد على مكتبة picqer/php-barcode-generator
 * تثبيت: composer require picqer/php-barcode-generator
 */
class BarcodeService
{
    /**
     * توليد باركود EAN-13 جديد للمنتج
     * الهيكل: 622 (مصر) + 4 أرقام الشركة + 5 أرقام المنتج + رقم تحقق
     */
    public function generateEAN13(int $productId): string
    {
        // بادئة مصرية 622 + معرف المحل (4 أرقام) + رقم المنتج (5 أرقام)
        $shopCode = str_pad(config('app.shop_code', '0001'), 4, '0', STR_PAD_LEFT);
        $prodCode = str_pad($productId, 5, '0', STR_PAD_LEFT);
        $partial  = '622' . $shopCode . $prodCode; // 12 رقم

        $checkDigit = $this->ean13CheckDigit($partial);

        return $partial . $checkDigit;
    }

    /**
     * توليد QR Code لمنتج (يحمل بيانات JSON)
     */
    public function generateQRData(Product $product): string
    {
        return json_encode([
            'id'    => $product->id,
            'sku'   => $product->sku,
            'name'  => $product->name,
            'price' => $product->selling_price,
        ]);
    }

    /**
     * توليد SVG للباركود (للطباعة)
     * يتطلب: composer require picqer/php-barcode-generator
     */
    public function toSVG(string $barcode, string $type = 'EAN13'): string
    {
        if (! class_exists(\Picqer\Barcode\BarcodeGeneratorSVG::class)) {
            // fallback: إرجاع نص الباركود مجرد
            return "<text>{$barcode}</text>";
        }

        $generator = new \Picqer\Barcode\BarcodeGeneratorSVG();
        $typeMap   = [
            'EAN13'   => \Picqer\Barcode\BarcodeGeneratorSVG::TYPE_EAN_13,
            'CODE128' => \Picqer\Barcode\BarcodeGeneratorSVG::TYPE_CODE_128,
            'QR'      => \Picqer\Barcode\BarcodeGeneratorSVG::TYPE_QRCODE,
        ];

        return $generator->getBarcode(
            $barcode,
            $typeMap[$type] ?? \Picqer\Barcode\BarcodeGeneratorSVG::TYPE_EAN_13,
            2,
            60
        );
    }

    /**
     * تعيين باركود لمنتج وحفظه
     */
    public function assignToProduct(Product $product, string $barcode = null, string $type = 'EAN13'): ProductBarcode
    {
        $barcode ??= $this->generateEAN13($product->id);

        // التحقق من التكرار
        if (ProductBarcode::where('barcode', $barcode)->exists()) {
            throw new \RuntimeException("الباركود {$barcode} مستخدم مسبقاً");
        }

        // إذا لم يكن للمنتج باركود رئيسي، نضعه كرئيسي
        $isPrimary = ! ProductBarcode::where('product_id', $product->id)->exists();

        $pb = ProductBarcode::create([
            'product_id'   => $product->id,
            'barcode'      => $barcode,
            'barcode_type' => $type,
            'is_primary'   => $isPrimary,
        ]);

        // تحديث حقل barcode الرئيسي في جدول products
        if ($isPrimary) {
            $product->update(['barcode' => $barcode]);
        }

        return $pb;
    }

    /**
     * طباعة ملصق باركود (HTML جاهز للطابعة الحرارية 58mm/80mm)
     */
    public function printLabel(Product $product, int $copies = 1): string
    {
        $svg    = $this->toSVG($product->barcode ?? $this->generateEAN13($product->id));
        $labels = '';

        for ($i = 0; $i < $copies; $i++) {
            $labels .= "
            <div class='label'>
                <div class='product-name'>{$product->name}</div>
                <div class='barcode-svg'>{$svg}</div>
                <div class='barcode-text'>{$product->barcode}</div>
                <div class='price'>السعر: {$product->selling_price} ج.م</div>
            </div>";
        }

        return "<!DOCTYPE html>
<html dir='rtl'>
<head>
<meta charset='UTF-8'>
<style>
  @media print { body { margin: 0; } }
  body { font-family: Arial, sans-serif; direction: rtl; }
  .label {
    width: 56mm; padding: 3mm; margin: 2mm;
    border: 1px dashed #ccc; display: inline-block;
    text-align: center; page-break-inside: avoid;
  }
  .product-name { font-size: 9pt; font-weight: bold; margin-bottom: 2mm; }
  .barcode-svg  { width: 100%; }
  .barcode-text { font-size: 8pt; letter-spacing: 1px; }
  .price { font-size: 9pt; margin-top: 2mm; font-weight: bold; }
</style>
</head>
<body>{$labels}
<script>window.onload = () => window.print();</script>
</body></html>";
    }

    // ─── Private ─────────────────────────────────────────
    private function ean13CheckDigit(string $partial12): int
    {
        $sum = 0;
        for ($i = 0; $i < 12; $i++) {
            $sum += (int) $partial12[$i] * ($i % 2 === 0 ? 1 : 3);
        }
        return (10 - ($sum % 10)) % 10;
    }
}
