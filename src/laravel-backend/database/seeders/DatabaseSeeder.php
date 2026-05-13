<?php

namespace Database\Seeders;

use App\Models\Product;
use App\Models\User;
use App\Models\UserProfile;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $demo = User::firstOrCreate(
            ['email' => 'demo@creditshop.local'],
            [
                'name' => 'Demo Shopper',
                'password' => 'password123',
            ],
        );
        UserProfile::firstOrCreate(
            ['user_key' => $demo->creditShopUserKey()],
            ['name' => $demo->name, 'email' => $demo->email],
        );

        $products = [
            ['Wireless Headphones', 'Premium noise-cancelling over-ear headphones with 30h battery', 9999, 'https://picsum.photos/seed/headphones/400/300', 'Electronics', 50],
            ['Mechanical Keyboard', 'RGB backlit tenkeyless mechanical keyboard with Cherry MX switches', 7499, 'https://picsum.photos/seed/keyboard/400/300', 'Electronics', 30],
            ['Classic Denim Jacket', 'Timeless denim jacket with button closure and chest pockets', 4999, 'https://picsum.photos/seed/denim/400/300', 'Clothing', 80],
            ['Running Sneakers', 'Lightweight breathable running shoes with responsive cushioning', 6999, 'https://picsum.photos/seed/sneakers/400/300', 'Sports', 60],
            ['Bamboo Desk Lamp', 'Adjustable LED desk lamp with USB charging port and 3 colour modes', 2999, 'https://picsum.photos/seed/desklamp/400/300', 'Home', 40],
            ['Yoga Mat', 'Non-slip eco-friendly 6mm thick yoga and exercise mat', 2499, 'https://picsum.photos/seed/yogamat/400/300', 'Sports', 100],
            ['The Art of Thinking Clearly', 'Bestselling guide to 99 cognitive biases that affect your decisions', 1499, 'https://picsum.photos/seed/bookthink/400/300', 'Books', 200],
            ['Ceramic Pour-Over Coffee Set', 'Handcrafted ceramic dripper with server and two mugs', 3499, 'https://picsum.photos/seed/coffeeset/400/300', 'Home', 25],
        ];

        foreach ($products as [$name, $description, $price, $imageUrl, $category, $stock]) {
            Product::firstOrCreate(
                ['name' => $name],
                [
                    'description' => $description,
                    'price' => $price,
                    'image_url' => $imageUrl,
                    'category' => $category,
                    'stock' => $stock,
                    'is_active' => true,
                ],
            );
        }
    }
}
