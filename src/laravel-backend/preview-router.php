<?php

$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: '/';
$method = $_SERVER['REQUEST_METHOD'];

if ($path === '/' || !str_starts_with($path, '/api')) {
    return false;
}

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Content-Type, X-CreditShop-User');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');

if ($method === 'OPTIONS') {
    exit;
}

$storePath = __DIR__.'/storage/app/preview-store.json';
$now = fn () => (int) floor(microtime(true) * 1000);

$seedProducts = [
    ['id' => 1, 'name' => 'Wireless Headphones', 'description' => 'Premium noise-cancelling over-ear headphones with 30h battery', 'price' => 9999, 'imageUrl' => 'https://picsum.photos/seed/headphones/400/300', 'category' => 'Electronics', 'stock' => 50, 'isActive' => true, 'createdAt' => 0],
    ['id' => 2, 'name' => 'Mechanical Keyboard', 'description' => 'RGB backlit tenkeyless mechanical keyboard with Cherry MX switches', 'price' => 7499, 'imageUrl' => 'https://picsum.photos/seed/keyboard/400/300', 'category' => 'Electronics', 'stock' => 30, 'isActive' => true, 'createdAt' => 0],
    ['id' => 3, 'name' => 'Classic Denim Jacket', 'description' => 'Timeless denim jacket with button closure and chest pockets', 'price' => 4999, 'imageUrl' => 'https://picsum.photos/seed/denim/400/300', 'category' => 'Clothing', 'stock' => 80, 'isActive' => true, 'createdAt' => 0],
    ['id' => 4, 'name' => 'Running Sneakers', 'description' => 'Lightweight breathable running shoes with responsive cushioning', 'price' => 6999, 'imageUrl' => 'https://picsum.photos/seed/sneakers/400/300', 'category' => 'Sports', 'stock' => 60, 'isActive' => true, 'createdAt' => 0],
    ['id' => 5, 'name' => 'Bamboo Desk Lamp', 'description' => 'Adjustable LED desk lamp with USB charging port and 3 colour modes', 'price' => 2999, 'imageUrl' => 'https://picsum.photos/seed/desklamp/400/300', 'category' => 'Home', 'stock' => 40, 'isActive' => true, 'createdAt' => 0],
    ['id' => 6, 'name' => 'Yoga Mat', 'description' => 'Non-slip eco-friendly 6mm thick yoga and exercise mat', 'price' => 2499, 'imageUrl' => 'https://picsum.photos/seed/yogamat/400/300', 'category' => 'Sports', 'stock' => 100, 'isActive' => true, 'createdAt' => 0],
    ['id' => 7, 'name' => 'The Art of Thinking Clearly', 'description' => 'Bestselling guide to 99 cognitive biases that affect your decisions', 'price' => 1499, 'imageUrl' => 'https://picsum.photos/seed/bookthink/400/300', 'category' => 'Books', 'stock' => 200, 'isActive' => true, 'createdAt' => 0],
    ['id' => 8, 'name' => 'Ceramic Pour-Over Coffee Set', 'description' => 'Handcrafted ceramic dripper with server and two mugs', 'price' => 3499, 'imageUrl' => 'https://picsum.photos/seed/coffeeset/400/300', 'category' => 'Home', 'stock' => 25, 'isActive' => true, 'createdAt' => 0],
];

function readJsonInput(): array {
    $raw = file_get_contents('php://input');
    return $raw ? (json_decode($raw, true) ?: []) : [];
}

function respond($payload, int $status = 200): void {
    http_response_code($status);
    echo json_encode($payload);
    exit;
}

function userKey(): string {
    return preg_replace('/[^A-Za-z0-9._:-]/', '', $_SERVER['HTTP_X_CREDITSHOP_USER'] ?? 'guest-user') ?: 'guest-user';
}

function activeProducts(array $store): array {
    return array_values(array_filter($store['products'], fn ($p) => $p['isActive']));
}

function findProductIndex(array $products, int $id): int {
    foreach ($products as $index => $product) {
        if ((int) $product['id'] === $id) return $index;
    }
    return -1;
}

function profileFor(array &$store, string $user, callable $now): array {
    if (!isset($store['profiles'][$user])) {
        $store['profiles'][$user] = [
            'principal' => $user,
            'name' => '',
            'email' => '',
            'memberSince' => $now(),
            'totalPurchases' => 0,
            'creditScore' => 750,
            'availableCredit' => 5000,
        ];
    }
    return $store['profiles'][$user];
}

function saveStore(string $storePath, array $store): void {
    file_put_contents($storePath, json_encode($store, JSON_PRETTY_PRINT));
}

if (!file_exists($storePath)) {
    saveStore($storePath, [
        'products' => $seedProducts,
        'cart' => [],
        'orders' => [],
        'profiles' => [],
        'nextProductId' => 9,
        'nextOrderId' => 1,
    ]);
}

$store = json_decode(file_get_contents($storePath), true);
$user = userKey();
$relative = substr($path, 4) ?: '/';

if ($relative === '/health') respond(['ok' => true]);

if ($relative === '/products' && $method === 'GET') {
    $page = max(1, (int) ($_GET['page'] ?? 1));
    $pageSize = max(1, (int) ($_GET['pageSize'] ?? 10));
    $products = activeProducts($store);
    respond([
        'items' => array_slice($products, ($page - 1) * $pageSize, $pageSize),
        'total' => count($products),
        'page' => $page,
        'pageSize' => $pageSize,
    ]);
}

if ($relative === '/products/search' && $method === 'GET') {
    $query = strtolower($_GET['q'] ?? '');
    respond(array_values(array_filter(activeProducts($store), fn ($p) => str_contains(strtolower($p['name'].' '.$p['description'].' '.$p['category']), $query))));
}

if (preg_match('#^/products/category/(.+)$#', $relative, $m) && $method === 'GET') {
    $category = urldecode($m[1]);
    respond(array_values(array_filter(activeProducts($store), fn ($p) => $p['category'] === $category)));
}

if (preg_match('#^/products/(\d+)$#', $relative, $m) && $method === 'GET') {
    $index = findProductIndex($store['products'], (int) $m[1]);
    respond($index >= 0 && $store['products'][$index]['isActive'] ? $store['products'][$index] : null);
}

if ($relative === '/products' && $method === 'POST') {
    $data = readJsonInput();
    $product = [
        'id' => $store['nextProductId']++,
        'name' => $data['name'] ?? '',
        'description' => $data['description'] ?? '',
        'price' => (int) ($data['price'] ?? 0),
        'imageUrl' => $data['imageUrl'] ?? '',
        'category' => $data['category'] ?? '',
        'stock' => (int) ($data['stock'] ?? 0),
        'isActive' => true,
        'createdAt' => $now(),
    ];
    $store['products'][] = $product;
    saveStore($storePath, $store);
    respond($product, 201);
}

if (preg_match('#^/products/(\d+)$#', $relative, $m) && $method === 'PUT') {
    $index = findProductIndex($store['products'], (int) $m[1]);
    if ($index < 0) respond(null);
    $data = readJsonInput();
    $store['products'][$index] = array_merge($store['products'][$index], [
        'name' => $data['name'] ?? $store['products'][$index]['name'],
        'description' => $data['description'] ?? $store['products'][$index]['description'],
        'price' => (int) ($data['price'] ?? $store['products'][$index]['price']),
        'imageUrl' => $data['imageUrl'] ?? $store['products'][$index]['imageUrl'],
        'category' => $data['category'] ?? $store['products'][$index]['category'],
        'stock' => (int) ($data['stock'] ?? $store['products'][$index]['stock']),
        'isActive' => (bool) ($data['isActive'] ?? $store['products'][$index]['isActive']),
    ]);
    saveStore($storePath, $store);
    respond($store['products'][$index]);
}

if (preg_match('#^/products/(\d+)$#', $relative, $m) && $method === 'DELETE') {
    $index = findProductIndex($store['products'], (int) $m[1]);
    if ($index < 0) respond(false);
    $store['products'][$index]['isActive'] = false;
    saveStore($storePath, $store);
    respond(true);
}

if ($relative === '/cart' && $method === 'GET') {
    $cart = [];
    foreach (($store['cart'][$user] ?? []) as $item) {
        $index = findProductIndex($store['products'], (int) $item['productId']);
        $item['product'] = $index >= 0 && $store['products'][$index]['isActive'] ? $store['products'][$index] : null;
        $cart[] = $item;
    }
    respond($cart);
}

if ($relative === '/cart' && $method === 'POST') {
    $data = readJsonInput();
    $productId = (int) ($data['productId'] ?? 0);
    $store['cart'][$user] ??= [];
    $found = false;
    foreach ($store['cart'][$user] as &$item) {
        if ((int) $item['productId'] === $productId) {
            $item['quantity'] += (int) ($data['quantity'] ?? 1);
            $found = true;
        }
    }
    if (!$found) $store['cart'][$user][] = ['productId' => $productId, 'quantity' => (int) ($data['quantity'] ?? 1), 'addedAt' => $now()];
    saveStore($storePath, $store);
    respond(null);
}

if (preg_match('#^/cart/(\d+)$#', $relative, $m) && $method === 'PUT') {
    $quantity = (int) (readJsonInput()['quantity'] ?? 0);
    $store['cart'][$user] = array_values(array_filter($store['cart'][$user] ?? [], function ($item) use ($m, $quantity) {
        if ((int) $item['productId'] !== (int) $m[1]) return true;
        return $quantity > 0;
    }));
    foreach ($store['cart'][$user] as &$item) {
        if ((int) $item['productId'] === (int) $m[1]) $item['quantity'] = $quantity;
    }
    saveStore($storePath, $store);
    respond(null);
}

if (preg_match('#^/cart/(\d+)$#', $relative, $m) && $method === 'DELETE') {
    $store['cart'][$user] = array_values(array_filter($store['cart'][$user] ?? [], fn ($item) => (int) $item['productId'] !== (int) $m[1]));
    saveStore($storePath, $store);
    respond(null);
}

if ($relative === '/cart' && $method === 'DELETE') {
    $store['cart'][$user] = [];
    saveStore($storePath, $store);
    respond(null);
}

if ($relative === '/orders' && $method === 'POST') {
    $cart = $store['cart'][$user] ?? [];
    if (!$cart) respond(null);
    $items = [];
    $subtotal = 0;
    foreach ($cart as $cartItem) {
        $index = findProductIndex($store['products'], (int) $cartItem['productId']);
        if ($index < 0 || !$store['products'][$index]['isActive'] || $store['products'][$index]['stock'] < $cartItem['quantity']) respond(null);
        $product = $store['products'][$index];
        $subtotal += $product['price'] * $cartItem['quantity'];
        $items[] = ['productId' => $product['id'], 'productName' => $product['name'], 'quantity' => $cartItem['quantity'], 'price' => $product['price']];
        $store['products'][$index]['stock'] -= $cartItem['quantity'];
    }
    $coupon = readJsonInput()['couponCode'] ?? null;
    $total = match ($coupon) {
        'SAVE10' => $subtotal - intdiv($subtotal, 10),
        'WELCOME20' => $subtotal - intdiv($subtotal, 5),
        'DEAL30' => $subtotal - intdiv($subtotal * 3, 10),
        default => $subtotal,
    };
    $order = ['id' => $store['nextOrderId']++, 'status' => 'pending', 'total' => $total, 'userId' => $user, 'createdAt' => $now(), 'updatedAt' => $now(), 'items' => $items];
    $store['orders'][] = $order;
    $store['cart'][$user] = [];
    $profile = profileFor($store, $user, $now);
    $profile['totalPurchases'] += $total;
    $profile['creditScore'] = min($profile['creditScore'] + intdiv($total, 10000) * 2, 850);
    $profile['availableCredit'] = min($profile['availableCredit'] + 100, 15000);
    $store['profiles'][$user] = $profile;
    saveStore($storePath, $store);
    respond($order);
}

if ($relative === '/orders' && $method === 'GET') respond(array_values(array_filter($store['orders'], fn ($o) => $o['userId'] === $user)));
if ($relative === '/orders/all' && $method === 'GET') respond($store['orders']);

if (preg_match('#^/orders/(\d+)$#', $relative, $m) && $method === 'GET') {
    foreach ($store['orders'] as $order) if ((int) $order['id'] === (int) $m[1] && $order['userId'] === $user) respond($order);
    respond(null);
}

if (preg_match('#^/orders/(\d+)/status$#', $relative, $m) && $method === 'PUT') {
    $status = readJsonInput()['status'] ?? 'pending';
    foreach ($store['orders'] as &$order) {
        if ((int) $order['id'] === (int) $m[1]) {
            $order['status'] = $status;
            $order['updatedAt'] = $now();
            saveStore($storePath, $store);
            respond($order);
        }
    }
    respond(null);
}

if ($relative === '/profile' && $method === 'GET') {
    $profile = profileFor($store, $user, $now);
    saveStore($storePath, $store);
    respond($profile);
}

if ($relative === '/profile' && $method === 'PUT') {
    $data = readJsonInput();
    $profile = profileFor($store, $user, $now);
    $profile['name'] = $data['name'] ?? $profile['name'];
    $profile['email'] = $data['email'] ?? $profile['email'];
    $store['profiles'][$user] = $profile;
    saveStore($storePath, $store);
    respond($profile);
}

if ($relative === '/admin/is-admin' && $method === 'GET') respond(true);
if ($relative === '/admin/setup' && $method === 'POST') respond(true);

respond(['message' => 'Not found'], 404);
