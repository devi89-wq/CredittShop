<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CreditProfileEvent extends Model
{
    protected $fillable = [
        'user_key',
        'credit_score',
        'available_credit',
        'total_purchases',
        'reason',
        'order_id',
    ];

    protected $casts = [
        'credit_score' => 'integer',
        'available_credit' => 'integer',
        'total_purchases' => 'integer',
        'order_id' => 'integer',
    ];
}
