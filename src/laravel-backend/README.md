# CreditShop Laravel Backend

This is the PHP Laravel API that powers the existing React frontend without changing the app screens.

## Setup

```bash
cd src/laravel-backend
composer install
Copy-Item .env.example .env
php artisan key:generate
New-Item -ItemType File -Force database/database.sqlite
php artisan migrate --seed
php artisan serve --host=127.0.0.1 --port=8002
```

Then run the frontend from `src/frontend`. Its Vite proxy sends `/api` requests to `http://127.0.0.1:8002`.

## API Coverage

- Product listing, detail, category filtering, search, create, update, soft-delete
- Cart add, update quantity, remove, clear
- Checkout/order creation with `SAVE10`, `WELCOME20`, and `DEAL30`
- Customer order history and order detail
- Profile read/update with credit score and available credit updates after purchases
- Admin order list, product management, status updates, and setup checks
