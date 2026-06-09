<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CashTransaction extends Model
{
    protected $fillable = [
        'branch_id', 'direction', 'method', 'amount',
        'currency_id', 'exchange_rate', 'amount_in_egp',
        'reference_type', 'reference_id', 'description',
        'user_id', 'transaction_date',
    ];

    protected $casts = [
        'amount'           => 'decimal:2',
        'exchange_rate'    => 'decimal:4',
        'amount_in_egp'    => 'decimal:2',
        'transaction_date' => 'datetime',
    ];

    public function branch(): BelongsTo   { return $this->belongsTo(Branch::class); }
    public function currency(): BelongsTo { return $this->belongsTo(Currency::class); }
    public function user(): BelongsTo     { return $this->belongsTo(User::class); }

    /** رصيد الخزنة في فرع معين */
    public static function balanceAt(int $branchId): float
    {
        $in  = static::where('branch_id', $branchId)->where('direction', 'in')->sum('amount_in_egp');
        $out = static::where('branch_id', $branchId)->where('direction', 'out')->sum('amount_in_egp');
        return (float) $in - (float) $out;
    }
}
