<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RotatingSaving extends Model
{
    protected $fillable = [
        'name', 'member_name', 'amount', 'type', 'transaction_date', 'notes', 'user_id',
    ];

    protected $casts = [
        'amount'           => 'decimal:2',
        'transaction_date' => 'date',
    ];

    public function user(): BelongsTo { return $this->belongsTo(User::class); }
}
