<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('products', function (Blueprint $table): void {
            $table->id();
            $table->string('name');
            $table->text('description');
            $table->unsignedBigInteger('price');
            $table->string('image_url')->default('');
            $table->string('category')->index();
            $table->unsignedInteger('stock')->default(0);
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
        });

        Schema::create('cart_items', function (Blueprint $table): void {
            $table->id();
            $table->string('user_key')->index();
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            $table->unsignedInteger('quantity');
            $table->timestamps();
            $table->unique(['user_key', 'product_id']);
        });

        Schema::create('orders', function (Blueprint $table): void {
            $table->id();
            $table->string('user_key')->index();
            $table->unsignedBigInteger('total');
            $table->string('status')->default('pending')->index();
            $table->timestamps();
        });

        Schema::create('order_items', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            $table->unsignedBigInteger('product_id');
            $table->string('product_name');
            $table->unsignedInteger('quantity');
            $table->unsignedBigInteger('price');
        });

        Schema::create('user_profiles', function (Blueprint $table): void {
            $table->string('user_key')->primary();
            $table->string('name')->default('');
            $table->string('email')->default('');
            $table->unsignedInteger('credit_score')->default(750);
            $table->unsignedInteger('available_credit')->default(500000); // keeping this for legacy UI compatibility if needed, or we can replace it. Let's keep it.
            $table->unsignedBigInteger('credit_limit')->default(500000); // $5000 limit
            $table->unsignedBigInteger('current_balance')->default(0);
            $table->unsignedInteger('on_time_payments')->default(0);
            $table->unsignedInteger('late_payments')->default(0);
            $table->unsignedBigInteger('total_purchases')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_profiles');
        Schema::dropIfExists('order_items');
        Schema::dropIfExists('orders');
        Schema::dropIfExists('cart_items');
        Schema::dropIfExists('products');
    }
};
