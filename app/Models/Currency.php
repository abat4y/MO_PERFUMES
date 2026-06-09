<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Currency extends Model
{
    protected $fillable = ['code', 'name', 'rate_to_egp', 'is_base'];

    protected $casts = [
        'rate_to_egp' => 'decimal:4',
        'is_base'     => 'boolean',
    ];

    public static function egp(): self
    {
        return static::where('is_base', true)->firstOrFail();
    }

    public function convertToEgp(float $amount): float
    {
        return $amount * (float) $this->rate_to_egp;
    }
}
