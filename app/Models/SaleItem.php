<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SaleItem extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'sale_id', 'product_id', 'quantity', 'unit',
        'unit_price', 'discount_pct', 'total_line', 'cost_at_sale',
    ];

    protected $casts = [
        'quantity'    => 'decimal:3',
        'unit_price'  => 'decimal:2',
        'discount_pct'=> 'decimal:2',
        'total_line'  => 'decimal:2',
        'cost_at_sale'=> 'decimal:2',
    ];

    public function sale(): BelongsTo    { return $this->belongsTo(Sale::class); }
    public function product(): BelongsTo { return $this->belongsTo(Product::class); }

    public function profit(): float
    {
        return (float) $this->total_line - ((float) $this->cost_at_sale * (float) $this->quantity);
    }
}
