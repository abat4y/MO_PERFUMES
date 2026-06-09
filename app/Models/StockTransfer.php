<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class StockTransfer extends Model
{
    protected $fillable = [
        'transfer_no', 'from_branch_id', 'to_branch_id',
        'status', 'created_by', 'approved_by', 'notes',
    ];

    public function fromBranch(): BelongsTo   { return $this->belongsTo(Branch::class, 'from_branch_id'); }
    public function toBranch(): BelongsTo     { return $this->belongsTo(Branch::class, 'to_branch_id'); }
    public function createdBy(): BelongsTo    { return $this->belongsTo(User::class, 'created_by'); }
    public function approvedBy(): BelongsTo   { return $this->belongsTo(User::class, 'approved_by'); }
    public function items(): HasMany          { return $this->hasMany(StockTransferItem::class, 'transfer_id'); }
}
