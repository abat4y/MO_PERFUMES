<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Withdrawal extends Model
{
    protected $fillable = [
        'person_name', 'amount', 'type', 'description',
        'branch_id', 'user_id', 'withdrawal_date',
    ];

    protected $casts = [
        'amount'          => 'decimal:2',
        'withdrawal_date' => 'date',
    ];

    public function branch(): BelongsTo { return $this->belongsTo(Branch::class); }
    public function user(): BelongsTo   { return $this->belongsTo(User::class); }
}
