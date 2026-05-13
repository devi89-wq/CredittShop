<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class UserProfile extends Model
{
    protected $primaryKey = 'user_key';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'user_key',
        'name',
        'email',
        'credit_score',
        'available_credit',
        'credit_limit',
        'current_balance',
        'on_time_payments',
        'late_payments',
        'total_purchases',
    ];

    protected $casts = [
        'credit_score' => 'integer',
        'available_credit' => 'integer',
        'credit_limit' => 'integer',
        'current_balance' => 'integer',
        'on_time_payments' => 'integer',
        'late_payments' => 'integer',
        'total_purchases' => 'integer',
    ];
}
