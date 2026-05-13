<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('credit_profile_events', function (Blueprint $table): void {
            $table->id();
            $table->string('user_key')->index();
            $table->unsignedInteger('credit_score');
            $table->unsignedInteger('available_credit');
            $table->unsignedBigInteger('total_purchases');
            $table->string('reason', 32)->default('purchase');
            $table->unsignedBigInteger('order_id')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('credit_profile_events');
    }
};
