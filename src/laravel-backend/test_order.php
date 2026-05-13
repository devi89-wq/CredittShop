<?php
$u = 'test_u_' . time();
$p = App\Models\UserProfile::firstOrCreate(['user_key' => $u]);
if ($p->wasRecentlyCreated) {
    $p->refresh();
}
$t = 486000;
if ($p->current_balance + $t > $p->credit_limit) {
    echo "Limit exceeded\n";
    echo "Limit: {$p->credit_limit}, Balance: {$p->current_balance}, Total: {$t}\n";
} else {
    echo "Limit OK\n";
}
$fs = new \App\Services\FraudDetectionService();
$a = $fs->evaluateOrder($u, $t);
if ($a) {
    echo "Fraud: {$a->reason}\n";
} else {
    echo "Fraud OK\n";
}
