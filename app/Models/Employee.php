<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Employee extends Model
{
    protected $fillable = [
        'name', 'phone', 'position', 'branch_id',
        'salary', 'advance_balance', 'hire_date', 'is_active',
    ];

    protected $casts = [
        'salary'          => 'decimal:2',
        'advance_balance' => 'decimal:2',
        'hire_date'       => 'date',
        'is_active'       => 'boolean',
    ];

    public function branch(): BelongsTo        { return $this->belongsTo(Branch::class); }
    public function transactions(): HasMany     { return $this->hasMany(EmployeeTransaction::class); }
}
