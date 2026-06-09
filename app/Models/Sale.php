<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Sale extends Model
{
    protected $fillable = [
        'invoice_no', 'branch_id', 'customer_id', 'user_id',
        'type', 'status', 'subtotal', 'discount_amount',
        'total', 'paid', 'change_returned', 'remaining',
        'notes', 'sale_date',
    ];

    protected $casts = [
        'subtotal'         => 'decimal:2',
        'discount_amount'  => 'decimal:2',
        'total'            => 'decimal:2',
        'paid'             => 'decimal:2',
        'change_returned'  => 'decimal:2',
        'remaining'        => 'decimal:2',
        'sale_date'        => 'datetime',
    ];

    // ─── Relations ───────────────────────────────────────
    public function branch(): BelongsTo   { return $this->belongsTo(Branch::class); }
    public function customer(): BelongsTo { return $this->belongsTo(Customer::class); }
    public function user(): BelongsTo     { return $this->belongsTo(User::class); }
    public function items(): HasMany      { return $this->hasMany(SaleItem::class); }
    public function payments(): HasMany   { return $this->hasMany(SalePayment::class); }

    // ─── Invoice number generator ─────────────────────────
    public static function generateInvoiceNo(int $branchId): string
    {
        $prefix = 'INV-' . $branchId . '-';
        $last = static::where('invoice_no', 'like', $prefix . '%')
            ->orderByDesc('id')
            ->value('invoice_no');

        $seq = $last ? ((int) substr($last, strlen($prefix))) + 1 : 1;

        return $prefix . str_pad($seq, 6, '0', STR_PAD_LEFT);
    }
}
