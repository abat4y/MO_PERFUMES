<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SupplierPayment extends Model
{
    protected $fillable = [
        'supplier_id', 'purchase_id', 'amount', 'method',
        'currency_id', 'exchange_rate', 'reference', 'user_id', 'notes', 'payment_date',
    ];

    protected $casts = [
        'amount'        => 'decimal:2',
        'exchange_rate' => 'decimal:4',
        'payment_date'  => 'date',
    ];

    public function supplier(): BelongsTo  { return $this->belongsTo(Supplier::class); }
    public function purchase(): BelongsTo  { return $this->belongsTo(Purchase::class); }
    public function currency(): BelongsTo  { return $this->belongsTo(Currency::class); }
    public function user(): BelongsTo      { return $this->belongsTo(User::class); }
}
