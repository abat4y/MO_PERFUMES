<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StockTransferItem extends Model
{
    public $timestamps = false;

    protected $fillable = ['transfer_id', 'product_id', 'quantity', 'quantity_received'];

    protected $casts = [
        'quantity'          => 'decimal:3',
        'quantity_received' => 'decimal:3',
    ];

    public function transfer(): BelongsTo { return $this->belongsTo(StockTransfer::class); }
    public function product(): BelongsTo  { return $this->belongsTo(Product::class); }
}
