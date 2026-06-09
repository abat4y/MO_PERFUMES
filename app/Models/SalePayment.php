<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SalePayment extends Model
{
    protected $fillable = [
        'sale_id', 'method', 'amount', 'currency_id',
        'exchange_rate', 'reference',
    ];

    protected $casts = [
        'amount'        => 'decimal:2',
        'exchange_rate' => 'decimal:4',
    ];

    public function sale(): BelongsTo     { return $this->belongsTo(Sale::class); }
    public function currency(): BelongsTo { return $this->belongsTo(Currency::class); }

    public function amountInEgp(): float
    {
        return (float) $this->amount * (float) $this->exchange_rate;
    }
}
