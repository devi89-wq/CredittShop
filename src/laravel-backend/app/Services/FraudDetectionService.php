<?php

namespace App\Services;

use App\Models\FraudAlert;
use App\Models\Order;
use Illuminate\Support\Facades\DB;

class FraudDetectionService
{
    /**
     * Evaluate the order for potential fraud based on velocity and deviation rules.
     * 
     * @return FraudAlert|null Returns a FraudAlert if flagged, otherwise null.
     */
    public function evaluateOrder(string $userKey, int $orderTotal): ?FraudAlert
    {
        // 1. Velocity Rule: More than 3 orders in the last hour
        $recentOrdersCount = Order::where('user_key', $userKey)
            ->where('created_at', '>=', now()->subHour())
            ->count();

        if ($recentOrdersCount >= 3) {
            return FraudAlert::create([
                'user_key' => $userKey,
                'reason' => 'High velocity: >3 orders in the last hour',
                'status' => 'pending',
            ]);
        }

        // 2. Deviation Rule: Order total > 300% of historical average order value
        $historicalOrders = Order::where('user_key', $userKey)
            ->where('status', '!=', 'cancelled')
            ->select(DB::raw('COUNT(*) as count, SUM(total) as total_spend'))
            ->first();

        if ($historicalOrders && $historicalOrders->count > 0) {
            $avgOrderValue = $historicalOrders->total_spend / $historicalOrders->count;
            if ($avgOrderValue > 0 && $orderTotal > ($avgOrderValue * 3)) {
                return FraudAlert::create([
                    'user_key' => $userKey,
                    'reason' => 'Large transaction deviation: Order > 300% of historical average',
                    'status' => 'pending',
                ]);
            }
        }

        return null; // Order passes fraud checks
    }
}
