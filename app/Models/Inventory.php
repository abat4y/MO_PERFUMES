<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Inventory extends Model
{
    protected $table = 'inventory';

    protected $fillable = [
        'product_id', 'branch_id', 'quantity_on_hand',
        'min_stock_alert', 'avg_cost', 'last_updated',
    ];

    protected $casts = [
        'quantity_on_hand' => 'decimal:3',
        'min_stock_alert'  => 'decimal:3',
        'avg_cost'         => 'decimal:2',
        'last_updated'     => 'datetime',
    ];

    public function product(): BelongsTo { return $this->belongsTo(Product::class); }
    public function branch(): BelongsTo  { return $this->belongsTo(Branch::class); }

    public function isLowStock(): bool
    {
        return (float) $this->quantity_on_hand <= (float) $this->min_stock_alert;
    }
}
