<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class InventoryMovement extends Model
{
    protected $fillable = [
        'product_id', 'branch_id', 'type', 'quantity',
        'unit_cost', 'quantity_before', 'quantity_after',
        'reference_type', 'reference_id', 'user_id', 'notes', 'moved_at',
    ];

    protected $casts = [
        'quantity'        => 'decimal:3',
        'unit_cost'       => 'decimal:2',
        'quantity_before' => 'decimal:3',
        'quantity_after'  => 'decimal:3',
        'moved_at'        => 'datetime',
    ];

    public function product(): BelongsTo { return $this->belongsTo(Product::class); }
    public function branch(): BelongsTo  { return $this->belongsTo(Branch::class); }
    public function user(): BelongsTo    { return $this->belongsTo(User::class); }
}
