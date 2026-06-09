<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\MorphMany;

class Supplier extends Model
{
    protected $fillable = ['name', 'phone', 'address', 'balance', 'currency_id', 'notes', 'is_active'];

    protected $casts = [
        'balance'   => 'decimal:2',
        'is_active' => 'boolean',
    ];

    public function currency(): BelongsTo     { return $this->belongsTo(Currency::class); }
    public function products(): HasMany        { return $this->hasMany(Product::class); }
    public function purchases(): HasMany       { return $this->hasMany(Purchase::class); }
    public function payments(): HasMany        { return $this->hasMany(SupplierPayment::class); }
    public function ledger(): MorphMany        { return $this->morphMany(AccountLedger::class, 'entity'); }
}
