<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\MorphMany;

class Customer extends Model
{
    protected $fillable = [
        'name', 'phone', 'address', 'region', 'route',
        'balance', 'branch_id', 'notes', 'is_active',
    ];

    protected $casts = [
        'balance'   => 'decimal:2',
        'is_active' => 'boolean',
    ];

    public function branch(): BelongsTo  { return $this->belongsTo(Branch::class); }
    public function sales(): HasMany     { return $this->hasMany(Sale::class); }
    public function ledger(): MorphMany  { return $this->morphMany(AccountLedger::class, 'entity'); }
}
