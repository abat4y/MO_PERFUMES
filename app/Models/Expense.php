<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Expense extends Model
{
    protected $fillable = [
        'branch_id', 'category', 'description', 'amount', 'user_id', 'expense_date',
    ];

    protected $casts = [
        'amount'       => 'decimal:2',
        'expense_date' => 'date',
    ];

    public function branch(): BelongsTo { return $this->belongsTo(Branch::class); }
    public function user(): BelongsTo   { return $this->belongsTo(User::class); }

    public static function categoryLabels(): array
    {
        return [
            'salary'      => 'مرتب',
            'rent'        => 'إيجار',
            'utilities'   => 'كهرباء / مياه',
            'transport'   => 'مواصلات',
            'commission'  => 'عمولة',
            'insurance'   => 'تأمينات',
            'maintenance' => 'صيانة',
            'other'       => 'أخرى',
        ];
    }
}
