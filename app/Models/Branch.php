<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Branch extends Model
{
    protected $fillable = ['name', 'address', 'phone', 'is_active', 'type'];

    protected $casts = ['is_active' => 'boolean'];

    public function users(): HasMany        { return $this->hasMany(User::class); }
    public function sales(): HasMany        { return $this->hasMany(Sale::class); }
    public function purchases(): HasMany    { return $this->hasMany(Purchase::class); }
    public function inventory(): HasMany    { return $this->hasMany(Inventory::class); }
    public function expenses(): HasMany     { return $this->hasMany(Expense::class); }
    public function withdrawals(): HasMany  { return $this->hasMany(Withdrawal::class); }
    public function cashTransactions(): HasMany { return $this->hasMany(CashTransaction::class); }
}
