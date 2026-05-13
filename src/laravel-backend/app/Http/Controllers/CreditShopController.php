<?php

namespace App\Http\Controllers;

use App\Models\CartItem;
use App\Models\CreditProfileEvent;
use App\Models\Order;
use App\Models\Product;
use App\Models\UserApiToken;
use App\Models\UserProfile;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class CreditShopController extends Controller
{
    private const STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];

    public function products(Request $request): JsonResponse
    {
        $page = max(1, (int) $request->integer('page', 1));
        $pageSize = max(1, (int) $request->integer('pageSize', 10));
        $query = Product::query()->where('is_active', true)->orderBy('id');
        $total = $query->count();

        return response()->json([
            'items' => $query->skip(($page - 1) * $pageSize)->take($pageSize)->get()->map(fn (Product $product) => $this->productPayload($product))->values(),
            'total' => $total,
            'page' => $page,
            'pageSize' => $pageSize,
        ]);
    }

    public function product(int $id): JsonResponse
    {
        $product = Product::query()->where('is_active', true)->find($id);
        return response()->json($product ? $this->productPayload($product) : null);
    }

    public function searchProducts(Request $request): JsonResponse
    {
        $search = trim((string) $request->query('q', ''));
        $products = Product::query()
            ->where('is_active', true)
            ->where(function ($query) use ($search): void {
                $query->where('name', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%")
                    ->orWhere('category', 'like', "%{$search}%");
            })
            ->orderBy('id')
            ->get()
            ->map(fn (Product $product) => $this->productPayload($product))
            ->values();

        return response()->json($products);
    }

    public function productsByCategory(string $category): JsonResponse
    {
        $products = Product::query()
            ->where('is_active', true)
            ->where('category', $category)
            ->orderBy('id')
            ->get()
            ->map(fn (Product $product) => $this->productPayload($product))
            ->values();

        return response()->json($products);
    }

    public function createProduct(Request $request): JsonResponse
    {
        $data = $this->validateProduct($request);
        $product = Product::create($this->productFill($data));

        return response()->json($this->productPayload($product), 201);
    }

    public function updateProduct(Request $request, int $id): JsonResponse
    {
        $product = Product::find($id);
        if (!$product) {
            return response()->json(null);
        }

        $data = $this->validateProduct($request, true);
        $product->update($this->productFill($data) + ['is_active' => (bool) $data['isActive']]);

        return response()->json($this->productPayload($product->fresh()));
    }

    public function deleteProduct(int $id): JsonResponse
    {
        $product = Product::find($id);
        if (!$product) {
            return response()->json(false);
        }

        $product->update(['is_active' => false]);
        return response()->json(true);
    }

    public function cart(Request $request): JsonResponse
    {
        $cart = CartItem::with('product')
            ->where('user_key', $this->userKey($request))
            ->orderBy('created_at')
            ->get()
            ->map(fn (CartItem $item) => $this->cartPayload($item))
            ->values();

        return response()->json($cart);
    }

    public function addToCart(Request $request): JsonResponse
    {
        $data = $request->validate([
            'productId' => ['required', 'integer', 'min:1', 'exists:products,id'],
            'quantity' => ['required', 'integer', 'min:1'],
        ]);

        $item = CartItem::firstOrNew([
            'user_key' => $this->userKey($request),
            'product_id' => $data['productId'],
        ]);
        $item->quantity = ($item->exists ? $item->quantity : 0) + (int) $data['quantity'];
        $item->save();

        return response()->json(null);
    }

    public function updateCartQuantity(Request $request, int $productId): JsonResponse
    {
        $data = $request->validate(['quantity' => ['required', 'integer', 'min:0']]);
        $item = CartItem::where('user_key', $this->userKey($request))->where('product_id', $productId)->first();

        if ($item && (int) $data['quantity'] === 0) {
            $item->delete();
        } elseif ($item) {
            $item->update(['quantity' => (int) $data['quantity']]);
        }

        return response()->json(null);
    }

    public function removeFromCart(Request $request, int $productId): JsonResponse
    {
        CartItem::where('user_key', $this->userKey($request))->where('product_id', $productId)->delete();
        return response()->json(null);
    }

    public function clearCart(Request $request): JsonResponse
    {
        CartItem::where('user_key', $this->userKey($request))->delete();
        return response()->json(null);
    }

    public function createOrder(Request $request): JsonResponse
    {
        $couponCode = $request->input('couponCode');
        $userKey = $this->userKey($request);

        $order = DB::transaction(function () use ($couponCode, $userKey): ?Order {
            $cartItems = CartItem::with('product')->where('user_key', $userKey)->lockForUpdate()->get();
            if ($cartItems->isEmpty()) {
                return null;
            }

            $subtotal = 0;
            foreach ($cartItems as $item) {
                if (!$item->product || !$item->product->is_active || $item->product->stock < $item->quantity) {
                    return null;
                }
                $subtotal += $item->product->price * $item->quantity;
            }

            $total = $this->applyCoupon($subtotal, $couponCode);
            
            $profile = $this->profileFor($userKey);
            if ($profile->current_balance + $total > $profile->credit_limit) {
                abort(400, 'Credit limit exceeded. Please pay off your balance first.');
            }

            $fraudService = new \App\Services\FraudDetectionService();
            $alert = $fraudService->evaluateOrder($userKey, $total);
            if ($alert) {
                abort(400, 'Order flagged for review: ' . $alert->reason);
            }

            $order = Order::create([
                'user_key' => $userKey,
                'total' => $total,
                'status' => 'pending',
            ]);

            foreach ($cartItems as $item) {
                $item->product->decrement('stock', $item->quantity);
                $order->items()->create([
                    'product_id' => $item->product_id,
                    'product_name' => $item->product->name,
                    'quantity' => $item->quantity,
                    'price' => $item->product->price,
                ]);
            }

            CartItem::where('user_key', $userKey)->delete();
            
            $analyzer = new \App\Services\CreditAnalyzerService();
            $analyzer->updateScoreOnPurchase($profile, $order->total, $order->id);

            return $order->load('items');
        });

        return response()->json($order ? $this->orderPayload($order) : null);
    }

    public function orders(Request $request): JsonResponse
    {
        $orders = Order::with('items')
            ->where('user_key', $this->userKey($request))
            ->latest()
            ->get()
            ->map(fn (Order $order) => $this->orderPayload($order))
            ->values();

        return response()->json($orders);
    }

    public function allOrders(): JsonResponse
    {
        $orders = Order::with('items')->latest()->get()->map(fn (Order $order) => $this->orderPayload($order))->values();
        return response()->json($orders);
    }

    public function order(Request $request, int $id): JsonResponse
    {
        $order = Order::with('items')->where('user_key', $this->userKey($request))->find($id);
        return response()->json($order ? $this->orderPayload($order) : null);
    }

    public function updateOrderStatus(Request $request, int $id): JsonResponse
    {
        $data = $request->validate(['status' => ['required', Rule::in(self::STATUSES)]]);
        $order = Order::with('items')->find($id);
        if (!$order) {
            return response()->json(null);
        }

        $order->update(['status' => $data['status']]);
        return response()->json($this->orderPayload($order->fresh()->load('items')));
    }

    public function profile(Request $request): JsonResponse
    {
        return response()->json($this->profilePayload($this->profileFor($this->userKey($request))));
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255'],
        ]);

        $profile = $this->profileFor($this->userKey($request));
        $profile->update($data);

        return response()->json($this->profilePayload($profile->fresh()));
    }

    public function isAdmin(): JsonResponse
    {
        return response()->json(true);
    }

    public function triggerAdminSetup(): JsonResponse
    {
        return response()->json(true);
    }

    public function payCreditBalance(Request $request): JsonResponse
    {
        $data = $request->validate([
            'amount' => ['required', 'integer', 'min:1'],
        ]);

        $profile = $this->profileFor($this->userKey($request));
        
        $analyzer = new \App\Services\CreditAnalyzerService();
        $analyzer->updateScoreOnPayment($profile, $data['amount']);

        // Mark pending orders as paid
        \App\Models\Order::where('user_key', $this->userKey($request))
             ->where('status', 'pending')
             ->update(['status' => 'paid']);

        return response()->json($this->profilePayload($profile->fresh()));
    }

    private function validateProduct(Request $request, bool $updating = false): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'description' => ['required', 'string'],
            'price' => ['required', 'integer', 'min:0'],
            'imageUrl' => ['nullable', 'string', 'max:2048'],
            'category' => ['required', 'string', 'max:255'],
            'stock' => ['required', 'integer', 'min:0'],
            'isActive' => [$updating ? 'required' : 'sometimes', 'boolean'],
        ]);
    }

    private function productFill(array $data): array
    {
        return [
            'name' => $data['name'],
            'description' => $data['description'],
            'price' => (int) $data['price'],
            'image_url' => $data['imageUrl'] ?? '',
            'category' => $data['category'],
            'stock' => (int) $data['stock'],
        ];
    }

    private function productPayload(Product $product): array
    {
        return [
            'id' => $product->id,
            'name' => $product->name,
            'createdAt' => $this->milliseconds($product->created_at),
            'description' => $product->description,
            'isActive' => (bool) $product->is_active,
            'stock' => $product->stock,
            'imageUrl' => $product->image_url,
            'category' => $product->category,
            'price' => $product->price,
        ];
    }

    private function cartPayload(CartItem $item): array
    {
        return [
            'productId' => $item->product_id,
            'addedAt' => $this->milliseconds($item->created_at),
            'quantity' => $item->quantity,
            'product' => $item->product && $item->product->is_active ? $this->productPayload($item->product) : null,
        ];
    }

    private function orderPayload(Order $order): array
    {
        return [
            'id' => $order->id,
            'status' => $order->status,
            'total' => $order->total,
            'userId' => $order->user_key,
            'createdAt' => $this->milliseconds($order->created_at),
            'updatedAt' => $this->milliseconds($order->updated_at),
            'items' => $order->items->map(fn ($item) => [
                'productId' => $item->product_id,
                'productName' => $item->product_name,
                'quantity' => $item->quantity,
                'price' => $item->price,
            ])->values(),
        ];
    }

    private function profilePayload(UserProfile $profile): array
    {
        return [
            'principal' => $profile->user_key,
            'name' => $profile->name,
            'email' => $profile->email,
            'memberSince' => $this->milliseconds($profile->created_at),
            'totalPurchases' => $profile->total_purchases,
            'creditScore' => $profile->credit_score,
            'availableCredit' => max($profile->credit_limit - $profile->current_balance, 0),
            'creditLimit' => $profile->credit_limit,
            'currentBalance' => $profile->current_balance,
            'onTimePayments' => $profile->on_time_payments,
            'latePayments' => $profile->late_payments,
        ];
    }

    private function userKey(Request $request): string
    {
        $fromToken = UserApiToken::resolveUserKeyFromBearer($request);
        if ($fromToken !== null) {
            return substr($fromToken, 0, 128);
        }

        return substr(preg_replace('/[^A-Za-z0-9._:-]/', '', $request->header('X-CreditShop-User', 'guest-user')) ?: 'guest-user', 0, 128);
    }

    private function profileFor(string $userKey): UserProfile
    {
        $profile = UserProfile::firstOrCreate(['user_key' => $userKey]);
        if ($profile->wasRecentlyCreated) {
            $profile->refresh();
        }
        return $profile;
    }

    public function creditInsights(Request $request): JsonResponse
    {
        $userKey = $this->userKey($request);
        $profile = $this->profileFor($userKey);
        $orders = Order::query()->where('user_key', $userKey)->get();

        $orderCount = $orders->count();
        $lifetimeSpend = (int) $orders->sum('total');
        $avgOrder = $orderCount > 0 ? intdiv($lifetimeSpend, $orderCount) : 0;

        $events = CreditProfileEvent::query()
            ->where('user_key', $userKey)
            ->orderBy('id')
            ->limit(60)
            ->get();

        $timeline = $events->map(fn (CreditProfileEvent $e) => [
            'at' => $this->milliseconds($e->created_at),
            'creditScore' => $e->credit_score,
            'availableCredit' => $e->available_credit,
            'totalPurchases' => $e->total_purchases,
            'reason' => $e->reason,
            'orderId' => $e->order_id,
        ])->values();

        $score = (int) $profile->credit_score;
        $available = max($profile->credit_limit - $profile->current_balance, 0);
        $ceiling = (int) $profile->credit_limit;
        $utilizationPct = $ceiling > 0 ? min(100, (int) round(($profile->current_balance / $ceiling) * 100)) : 0;

        $memberMonths = max(0, (int) $profile->created_at?->diffInMonths(now()));

        $factors = $this->buildCreditFactors(
            $score,
            $orderCount,
            $lifetimeSpend,
            $avgOrder,
            $utilizationPct,
            $memberMonths,
        );

        $riskBand = $score >= 720 ? 'low' : ($score >= 620 ? 'medium' : 'elevated');

        $recommendations = $this->buildRecommendations($score, $orderCount, $utilizationPct, $memberMonths);

        return response()->json([
            'summary' => [
                'orderCount' => $orderCount,
                'lifetimeSpend' => $lifetimeSpend,
                'avgOrderValue' => $avgOrder,
                'creditScore' => $score,
                'availableCredit' => $available,
                'totalPurchases' => (int) $profile->total_purchases,
                'utilizationApproxPct' => $utilizationPct,
                'memberMonths' => $memberMonths,
                'riskBand' => $riskBand,
            ],
            'factors' => $factors,
            'recommendations' => $recommendations,
            'timeline' => $timeline,
        ]);
    }

    /**
     * @return list<array{name: string, impact: string, detail: string}>
     */
    private function buildCreditFactors(
        int $score,
        int $orderCount,
        int $lifetimeSpend,
        int $avgOrder,
        int $utilizationPct,
        int $memberMonths,
    ): array {
        $factors = [];

        $factors[] = [
            'name' => 'Repayment & purchase history',
            'impact' => $orderCount >= 5 ? 'positive' : ($orderCount >= 1 ? 'neutral' : 'neutral'),
            'detail' => $orderCount === 0
                ? 'No completed orders yet; profile is based on defaults.'
                : "{$orderCount} completed order(s), lifetime spend " . number_format($lifetimeSpend / 100, 0, '.', ',') . ' USD.',
        ];

        $factors[] = [
            'name' => 'Credit limit headroom',
            'impact' => $utilizationPct <= 40 ? 'positive' : ($utilizationPct <= 70 ? 'neutral' : 'negative'),
            'detail' => "Approximate utilization of modeled limit: {$utilizationPct}% (higher headroom supports stronger profiles).",
        ];

        $factors[] = [
            'name' => 'Order size stability',
            'impact' => $avgOrder > 0 && $avgOrder < 500_000 ? 'positive' : 'neutral',
            'detail' => $orderCount === 0
                ? 'Average order value will appear after checkout.'
                : 'Average order value ' . number_format($avgOrder / 100, 0, '.', ',') . ' USD.',
        ];

        $factors[] = [
            'name' => 'Account seasoning',
            'impact' => $memberMonths >= 6 ? 'positive' : 'neutral',
            'detail' => "Member for {$memberMonths} month(s); longer positive history strengthens the profile.",
        ];

        $factors[] = [
            'name' => 'Modeled score band',
            'impact' => $score >= 740 ? 'positive' : ($score >= 670 ? 'neutral' : 'negative'),
            'detail' => "Current modeled score {$score} / 850 (educational simulation for this storefront).",
        ];

        return $factors;
    }

    /**
     * @return list<string>
     */
    private function buildRecommendations(
        int $score,
        int $orderCount,
        int $utilizationPct,
        int $memberMonths,
    ): array {
        $out = [];
        if ($orderCount < 3) {
            $out[] = 'Complete a few successful checkouts to strengthen your simulated payment history.';
        }
        if ($utilizationPct > 60) {
            $out[] = 'Consider spacing larger purchases so modeled available credit stays comfortable.';
        }
        if ($score < 700) {
            $out[] = 'On-time completion of orders in this demo increases the modeled score toward the 850 ceiling.';
        }
        if ($memberMonths < 3) {
            $out[] = 'Return over time; account age is part of how this prototype weights stability.';
        }
        if ($out === []) {
            $out[] = 'Profile looks balanced for this simulation; keep monitoring after each purchase.';
        }

        return $out;
    }


    private function applyCoupon(int $subtotal, ?string $couponCode): int
    {
        return match ($couponCode) {
            'SAVE10' => $subtotal - intdiv($subtotal, 10),
            'WELCOME20' => $subtotal - intdiv($subtotal, 5),
            'DEAL30' => $subtotal - intdiv($subtotal * 3, 10),
            default => $subtotal,
        };
    }

    private function milliseconds($date): int
    {
        return $date ? $date->getTimestamp() * 1000 : 0;
    }
}
