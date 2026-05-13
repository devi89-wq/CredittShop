<?php
$u = 'test_u_' . time();
$p = App\Models\UserProfile::firstOrCreate(['user_key' => $u]);
if ($p->wasRecentlyCreated) {
    $p->refresh();
}
$t = 486000;
try {
    $analyzer = new \App\Services\CreditAnalyzerService();
    $analyzer->updateScoreOnPurchase($p, $t, 1);
    echo "Success!\n";
} catch (\Exception $e) {
    echo "ERROR: " . $e->getMessage() . "\n";
}
