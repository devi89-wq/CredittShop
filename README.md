# CreditShop

## Project description

**Credit Profile for E-Commerce Customers:** Building a system to create and analyze credit profiles of e-commerce customers.

## Project statement

Using technology to create a credit profile of e-commerce customers.

## How this codebase implements the brief

| Goal | What you will find |
|------|---------------------|
| **Create** credit profiles | Each shopper gets a persisted profile (`credit_score`, `available_credit`, `total_purchases`). Successful checkouts update the profile and append a row to `credit_profile_events` for auditability. |
| **Analyze** credit profiles | `GET /api/credit/insights` summarizes orders, utilization-style signals, risk band, factor narratives, and recommendations. The **Profile** page charts score snapshots after purchases and lists those factors. |

This is a **prototype simulation** for coursework or demos—not consumer reporting or lending.

---

## Repository layout

- **`src/frontend/`** — React (Vite) storefront and customer experience  
- **`src/laravel-backend/`** — Laravel API (products, cart, orders, profiles, auth)  
- **`AGENTS.md`** — install, typecheck, and run commands for contributors  
