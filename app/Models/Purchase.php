<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Purchase extends Model
{
    protected $fillable = [
        'invoice_no', 'supplier_id', 'branch_id', 'user_id',
        'status', 'subtotal', 'discount_amount', 'total',
        'paid', 'remaining', 'currency_id', 'exchange_rate',
        'notes', 'purchase_date',
    ];

    protected $casts = [
        'subtotal'        => 'decimal:2',
        'discount_amount' => 'decimal:2',
        'total'           => 'decimal:2',
        'paid'            => 'decimal:2',
        'remaining'       => 'decimal:2',
        'exchange_rate'   => 'decimal:4',
        'purchase_date'   => 'date',
    ];

    public function supplier(): BelongsTo  { return $this->belongsTo(Supplier::class); }
    public function branch(): BelongsTo    { return $this->belongsTo(Branch::class); }
    public function user(): BelongsTo      { return $this->belongsTo(User::class); }
    public function currency(): BelongsTo  { return $this->belongsTo(Currency::class); }
    public function items(): HasMany       { return $this->hasMany(PurchaseItem::class); }
    public function payments(): HasMany    { return $this->hasMany(SupplierPayment::class); }
}
