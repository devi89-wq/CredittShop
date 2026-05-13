<?php

use Illuminate\Support\Facades\Artisan;

Artisan::command('creditshop:ready', function (): void {
    $this->info('CreditShop Laravel backend is ready.');
});
