<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\CreditShopController;
use Illuminate\Support\Facades\Route;

Route::get('/health', fn () => ['ok' => true]);

Route::post('/auth/register', [AuthController::class, 'register']);
Route::post('/auth/login', [AuthController::class, 'login']);
Route::get('/auth/me', [AuthController::class, 'me']);
Route::post('/auth/logout', [AuthController::class, 'logout']);

Route::controller(CreditShopController::class)->group(function (): void {
    Route::get('/products', 'products');
    Route::get('/products/search', 'searchProducts');
    Route::get('/products/category/{category}', 'productsByCategory');
    Route::get('/products/{id}', 'product')->whereNumber('id');
    Route::post('/products', 'createProduct');
    Route::put('/products/{id}', 'updateProduct')->whereNumber('id');
    Route::delete('/products/{id}', 'deleteProduct')->whereNumber('id');

    Route::get('/cart', 'cart');
    Route::post('/cart', 'addToCart');
    Route::put('/cart/{productId}', 'updateCartQuantity')->whereNumber('productId');
    Route::delete('/cart/{productId}', 'removeFromCart')->whereNumber('productId');
    Route::delete('/cart', 'clearCart');

    Route::post('/orders', 'createOrder');
    Route::get('/orders', 'orders');
    Route::get('/orders/all', 'allOrders');
    Route::get('/orders/{id}', 'order')->whereNumber('id');
    Route::put('/orders/{id}/status', 'updateOrderStatus')->whereNumber('id');

    Route::get('/profile', 'profile');
    Route::put('/profile', 'updateProfile');
    Route::get('/credit/insights', 'creditInsights');
    Route::post('/credit/pay', 'payCreditBalance');
    Route::get('/admin/is-admin', 'isAdmin');
    Route::post('/admin/setup', 'triggerAdminSetup');
});
