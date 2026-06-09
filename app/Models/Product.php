<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Product extends Model
{
    protected $fillable = [
        'name', 'name_ar', 'sku', 'barcode', 'category_id', 'supplier_id',
        'unit', 'cost_price', 'selling_price', 'wholesale_price',
        'image', 'notes', 'is_active',
    ];

    protected $casts = [
        'cost_price'      => 'decimal:2',
        'selling_price'   => 'decimal:2',
        'wholesale_price' => 'decimal:2',
        'is_active'       => 'boolean',
    ];

    // ─── Relations ───────────────────────────────────────
    public function category(): BelongsTo
    {
        return $this->belongsTo(ProductCategory::class);
    }

    public function supplier(): BelongsTo
    {
        return $this->belongsTo(Supplier::class);
    }

    public function barcodes(): HasMany
    {
        return $this->hasMany(ProductBarcode::class);
    }

    public function inventory(): HasMany
    {
        return $this->hasMany(Inventory::class);
    }

    public function saleItems(): HasMany
    {
        return $this->hasMany(SaleItem::class);
    }

    public function purchaseItems(): HasMany
    {
        return $this->hasMany(PurchaseItem::class);
    }

    // ─── Helpers ─────────────────────────────────────────

    /** إجمالي الكمية عبر كل الفروع */
    public function totalStock(): float
    {
        return (float) $this->inventory()->sum('quantity_on_hand');
    }

    /** الكمية في فرع معين */
    public function stockAt(int $branchId): float
    {
        return (float) $this->inventory()
            ->where('branch_id', $branchId)
            ->value('quantity_on_hand') ?? 0;
    }

    /** البحث بالباركود أو الاسم أو الكود */
    public static function findByBarcode(string $barcode): ?self
    {
        // البحث في الباركود الرئيسي أولاً
        $product = static::where('barcode', $barcode)->first();

        if (! $product) {
            // البحث في جدول الباركودات الإضافية
            $pb = ProductBarcode::where('barcode', $barcode)->first();
            $product = $pb?->product;
        }

        return $product;
    }

    /** توليد SKU تلقائي */
    public static function generateSku(): string
    {
        $last = static::orderByDesc('id')->value('id') ?? 0;
        return 'PRF-' . str_pad($last + 1, 5, '0', STR_PAD_LEFT);
    }
}
