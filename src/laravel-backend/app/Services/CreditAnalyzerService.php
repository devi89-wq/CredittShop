<?php

namespace App\Services;

use App\Models\UserProfile;
use App\Models\CreditProfileEvent;

class CreditAnalyzerService
{
    /**
     * Recalculate credit score based on new payment or purchase event.
     */
    public function updateScoreOnPayment(UserProfile $profile, int $paymentAmount): void
    {
        // Add on-time payment
        $profile->increment('on_time_payments');

        // Payment logic: $100 paid -> +1 to score, max 850
        $scoreIncrease = min(intdiv($paymentAmount, 10000), 10); // cap max +10 per payment
        
        $profile->update([
            'credit_score' => min($profile->credit_score + $scoreIncrease, 850),
            'current_balance' => max($profile->current_balance - $paymentAmount, 0),
        ]);

        CreditProfileEvent::create([
            'user_key' => $profile->user_key,
            'credit_score' => $profile->credit_score,
            'available_credit' => max($profile->credit_limit - $profile->current_balance, 0),
            'total_purchases' => $profile->total_purchases,
            'reason' => 'payment',
        ]);
    }

    public function updateScoreOnPurchase(UserProfile $profile, int $purchaseAmount, ?int $orderId = null): void
    {
        $newBalance = $profile->current_balance + $purchaseAmount;
        
        // Calculate new utilization percentage
        $utilizationPct = $profile->credit_limit > 0 ? ($newBalance / $profile->credit_limit) * 100 : 0;
        
        $scorePenalty = 0;
        if ($utilizationPct >= 100) {
            $scorePenalty = 200; // Severe penalty: drops from 750 to 550 (Poor / Bad)
        } elseif ($utilizationPct >= 95) {
            $scorePenalty = 150; // High penalty: drops from 750 to 600 (Fair / Average)
        } elseif ($utilizationPct >= 80) {
            $scorePenalty = 80;
        } elseif ($utilizationPct >= 50) {
            $scorePenalty = 40;
        } elseif ($utilizationPct >= 30) {
            $scorePenalty = 15;
        }

        $profile->update([
            'credit_score' => max($profile->credit_score - $scorePenalty, 300), // floor is 300
            'current_balance' => $newBalance,
            'total_purchases' => $profile->total_purchases + $purchaseAmount,
        ]);

        CreditProfileEvent::create([
            'user_key' => $profile->user_key,
            'credit_score' => $profile->credit_score,
            'available_credit' => max($profile->credit_limit - $profile->current_balance, 0),
            'total_purchases' => $profile->total_purchases,
            'reason' => 'purchase - high utilization',
            'order_id' => $orderId,
        ]);
    }
}
