<?php
try {
    App\Models\CreditProfileEvent::create(['user_key' => 'u1', 'credit_score' => 700, 'available_credit' => 1000, 'total_purchases' => 500, 'reason' => 'test', 'order_id' => 1]);
    echo "Success!\n";
} catch (\Exception $e) {
    echo "ERROR: " . $e->getMessage() . "\n";
}
