<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphTo;

class AccountLedger extends Model
{
    protected $table = 'account_ledger';

    protected $fillable = [
        'entity_type', 'entity_id', 'debit', 'credit', 'balance',
        'reference_type', 'reference_id', 'description', 'user_id', 'entry_date',
    ];

    protected $casts = [
        'debit'      => 'decimal:2',
        'credit'     => 'decimal:2',
        'balance'    => 'decimal:2',
        'entry_date' => 'datetime',
    ];

    public function entity(): MorphTo  { return $this->morphTo(); }
    public function user(): BelongsTo  { return $this->belongsTo(User::class); }
}
