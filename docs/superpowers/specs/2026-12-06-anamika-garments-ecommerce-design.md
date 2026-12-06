# Anamika Garments — Full-Fledged E-Commerce Platform Design Document

**Date:** 2026-12-06  
**Status:** Approved (Ready for Implementation Plan)  
**Source Inputs:**
- Technical Blueprint v1.1 (MySQL hosting edition, 6 Dec 2026)
- [anamika_garments_design_system.md](file:///d:/Codozent%20project/Anamika%20Project/anamika_garments_design_system.md)
- Stitch UI HTML Prototypes (`anamika_garments_home_storefront`, `anamika_garments_shop_all`, `anamika_garments_product_detail`)

---

## 1. Intent & Why

Build a custom, responsive, single-store e-commerce platform for **Anamika Garments** (medical, nursing, paramedical, dental, student, and industrial professional wear across India). Customers need to discover garments by category or profession, pick size/colour/material variants with live INR pricing and stock, personalise eligible **Name Plates**, pay via **Razorpay** or configurable **Cash on Delivery (COD)**, and track shipments. Store owners and staff need a secure `/admin` control centre to manage the entire catalogue, inventory, orders, courier bookings, CMS content, bulk institutional enquiries, reports, and live brand identity/theme settings without editing code.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **100% Mobile-Responsive Storefront & Admin:** Every storefront page (375px mobile, tablet, desktop) and every `/admin` module (collapsible sidebar drawer, horizontal-scroll/card-stacked tables, 44px+ touch targets, mobile filter & cart drawers) must work seamlessly on mobile devices.
- **Complete Storefront (14 pages):** Home, Shop/All Products, Category pages, Shop by Profession, Product Detail, Name Plate Configurator, Cart, Checkout, My Account, Bulk Orders, Size Chart, About/Contact, FAQ/Policies, Order Success.
- **Database-Driven Catalogue & Variants:** Zero hardcoded sizes, colours, materials, or prices. Reusable attributes generate unique variant SKUs with independent price, stock, and active state.
- **Name Plate Personalisation:** Category-to-colour mapping (11 categories), material (`Brass Coated`, `Acrylic`, `Acrylic Coated`), fitting (`Safety Pin`, `Magnetic`), glass shield (`Yes`/`No`), character-limited name & designation, server-calculated surcharges, and immutable order-item snapshots.
- **Reliable Payments & Shipping:** Server-side Razorpay order creation, signature verification, and idempotent webhook processing; provider-independent shipping module starting with NimbusPost (serviceability, booking, AWB, label, tracking, NDR/RTO) plus configurable COD controls.
- **Full `/admin` Dashboard (17 modules):** Dashboard, Products, Categories, Attributes, Pricing & Offers, Inventory, Orders, Customers, Payments, Shipping, Bulk Enquiries, CMS, Reviews, Reports, Settings, Admin Users (RBAC), and Appearance/Branding (Section 20 logo + CSS-token theme editor with draft/preview/publish/rollback).
- **Security & Data Integrity:** Argon2id password hashing, HttpOnly/SameSite sessions, backend-enforced RBAC, AES-256-GCM encrypted integration secrets, InnoDB transactions, `DECIMAL(12,2)` money fields, and immutable order/invoice snapshots.

### Non-Goals
- Multi-vendor / marketplace functionality (single-store only).
- Native mobile apps (iOS/Android).
- Automated WhatsApp Business API messaging at launch (WhatsApp click-to-chat only).
- Complex ERP/accounting suite beyond GST-ready PDF invoices and CSV operational exports.
- Multi-currency or multi-language support at launch (INR and English only).

### Anti-Goals
- **Trusting the browser for money or stock:** Never accept client-submitted prices, discounts, shipping fees, or totals; never mark an order paid from a browser callback alone.
- **Hardcoding or CSS/script injection:** Never hardcode product attributes in frontend code; never interpret admin theme inputs as raw CSS/HTML/JS.
- **Destructive history loss:** Never hard-delete products, categories, attributes, or users referenced by historical orders/payments; archive/soft-delete only.
- **Unverified hosting assumptions:** Never require Redis, Docker, or multiple persistent Node processes to boot on Hostinger shared hosting.

---

## 3. Constraints

- **Hosting & Runtime:** Hostinger Unlimited Web Hosting (shared Node.js hosting) initially; must run cleanly as **one Node.js process** without mandatory Redis or background daemon workers. Scheduled tasks (e.g., NimbusPost tracking polling, reservation expiry cleanup) must work via HTTP cron endpoints or in-request/lightweight triggers.
- **Database:** MySQL (InnoDB) managed via **Prisma ORM** with versioned migrations. All currency fields use `DECIMAL(12,2)`; timestamps stored in UTC.
- **Media Storage:** Product images, banners, logos, favicons, and generated PDF invoices stored in **Cloudflare R2** (via an S3-compatible storage adapter with a local filesystem fallback for local dev), storing only URLs/keys in MySQL.
- **Mandatory Business Rule:** Display *"No replacement or return. Please check the size chart before ordering."* clearly on product pages and checkout, and record `policy_version` + `policy_accepted_at` on every order. (Exact final wording and 48-hour damaged-item exception require client sign-off before go-live.)
- **Customer Accounts & Guest Checkout:** Both **guest checkout** (with signed order-tracking & invoice-download link) and **registered customer accounts** (saved addresses, order history, wishlist) are supported.
- **GST & Tax Rules:** Configurable in `/admin/settings` (defaulting to **GST-inclusive** pricing with optional per-product HSN/tax rate, CGST+SGST vs. IGST state split, and an optional **customer GSTIN** field at checkout).
- **Shipping & COD Rules:** Shipping fees use **admin-configured flat/free-threshold rules** in `store_settings` combined with NimbusPost pincode serviceability checks; **personalised Name Plates are prepaid-only (COD disabled)**.
- **Name Plate Configurator:** Supports `stock_tracking = false` (made-to-order) while preserving the 11-category colour map (Section 6.1), character limits, and surcharges in `/admin/settings`.
- **Hosting-Safe Runtime:** Use Node.js `crypto.scrypt` (zero native-addon build risk on Hostinger shared hosting), HTTP-triggered `/api/cron/*` endpoints for tracking sync & reservation expiry, Nodemailer SMTP transport, and lazy PDF invoice generation cached in Cloudflare R2.
- **Pending Client Data (Section 6.3):** 6 of the 15 initial products have "Price/sizes to confirm", plus GST/tax rules, scrub colour names, magnetic/glass surcharges, and live Razorpay/NimbusPost credentials. The system must allow products to remain in `draft` until confirmed.

---

## 4. Approaches Considered & Selected

### Approach 1: Unified Next.js Full-Stack Monolith *(Selected)*
- **Stack:** Single `Next.js` (App Router, TypeScript, Tailwind CSS) application containing the SSR/RSC storefront, `/admin` dashboard, and modular backend API (`src/app/api/*` + `src/modules/*`) backed by `Prisma` → `MySQL`.
- **Why chosen:** Runs as a single Node.js process on Hostinger shared hosting, eliminates CORS and dual-deployment complexity, shares TypeScript types and Zod schemas between frontend and backend, and keeps modular domain boundaries (`src/modules/*`) clean enough to extract into a separate API later if traffic demands a VPS.

### Approach 2: Split Next.js Frontend + NestJS Backend *(Rejected)*
- **Stack:** Separate `Next.js` web app and `NestJS` REST API app.
- **Why rejected:** Requires two separate Node.js processes/ports, which conflicts with Hostinger shared-hosting constraints and adds deployment/maintenance overhead for a single-store launch.

---

## 5. System Architecture & Module Boundaries

The codebase is organised as a **modular monolith** inside a single Next.js App Router repository:

```
src/
├── app/
│   ├── (storefront)/          # Public & customer-authenticated storefront pages
│   ├── admin/                 # Protected /admin dashboard pages
│   └── api/                   # REST route handlers (checkout, webhooks, admin CRUD, cron)
├── modules/
│   ├── auth/                  # Argon2id, sessions, password reset, RBAC guards
│   ├── catalogue/             # Products, categories, professions, images, search/filters
│   ├── attributes/            # Attributes, values (HEX), variant generation & SKU uniqueness
│   ├── inventory/             # Stock levels, reservations, movements, low-stock alerts
│   ├── cart/                  # Persistent/guest cart, coupon eligibility, server recalculation
│   ├── checkout/              # Idempotent order creation, policy snapshot, COD rules
│   ├── orders/                # State machine, status history, cancellation requests
│   ├── payments/              # Razorpay adapter, signature/webhook verification, refunds
│   ├── shipping/              # Provider-independent interface + NimbusPost adapter
│   ├── invoices/              # Sequential invoice numbers + immutable PDF generation
│   ├── notifications/         # Transactional email (SMTP/provider) with retries & logs
│   ├── cms/                   # Banners, homepage sections, static pages, FAQs, testimonials, nav
│   ├── bulk-enquiries/        # B2B institution enquiry capture & admin pipeline
│   ├── branding/              # Section 20 logo/favicon upload + CSS-token theme versioning
│   ├── reports/               # Sales, order, product, inventory, payment, shipping, CSV export
│   └── audit/                 # Audit logs for admin actions & credential/branding changes
├── lib/
│   ├── db.ts                  # Prisma MySQL client singleton
│   ├── crypto.ts              # AES-256-GCM encryption for integration_credentials
│   ├── storage.ts             # Object storage adapter (Cloudflare R2 / local dev)
│   └── rate-limit.ts          # MySQL/in-memory rate limiter (no Redis required)
└── components/                # Shared UI primitives (from Design System + Stitch prototypes)
```

---

## 6. Storefront & Admin Route Map

### 6.1 Customer Storefront (`(storefront)`)
- `/` — **Home:** Announcement bar, header/nav, search, hero banners, category tiles, best sellers, new arrivals, shop by profession, trust points, testimonials, bulk-order CTA, footer (driven by CMS `homepage_sections`).
- `/shop` — **Shop / All Products:** Responsive grid, search (name/SKU/keywords), filters (category, profession, size, colour, material, price), sorting (newest, popularity, price asc/desc), pagination.
- `/category/[slug]` — **Category Pages:** Aprons, Nursing Uniforms, Scrubs/OT Dress, Sweaters, Name Plates, Accessories.
- `/profession/[slug]` — **Shop by Profession:** Doctors, Nursing Staff, Paramedical/OT, Dental, Students, Industrial.
- `/product/[slug]` — **Product Detail:** Multi-photo gallery with zoom, interactive variant selectors (disabling unavailable combos), live SKU/price/stock, size chart modal, mandatory no-return notice, add-to-cart, buy-now, WhatsApp enquiry, related products, approved reviews.
- `/name-plates` — **Name Plate Configurator:** Category (auto-maps plate colour per Section 6.1), material, fitting, glass shield, character-limited name & designation, live surcharge calculation.
- `/cart` — **Cart:** Variant summary, quantity edits, coupon code, subtotal, shipping estimate.
- `/checkout` — **Checkout:** Contact, saved/new address, pincode check, payment method (Razorpay / eligible COD), mandatory policy checkbox, order summary.
- `/order-success/[orderNumber]` — **Order Success:** Order reference, payment status, summary, next steps.
- `/account/*` — **My Account:** Login/register/reset, profile, saved addresses, order history, order detail + tracking + invoice PDF download, eligible cancellation request, wishlist.
- `/bulk-orders` — **Bulk Orders:** Institution enquiry form (institution, contact, city, products, qty, printing requirement).
- `/size-chart`, `/about`, `/contact`, `/faq`, `/policies/[slug]` — **Info & Legal Pages.**

### 6.2 Admin Dashboard (`/admin`)
Protected by session + RBAC middleware across 6 roles (`Owner/Superadmin`, `Store Manager`, `Order Operator`, `Catalogue Manager`, `Branding Manager`, `Read-only Analyst`):
- `/admin` — Overview KPIs (revenue, orders, AOV, top products, low-stock alerts, pending enquiries).
- `/admin/products` & `/admin/products/[id]` — Full CRUD, variant matrix generator, image ordering, SEO.
- `/admin/categories`, `/admin/attributes` — CRUD + archive/soft-delete, HEX swatches.
- `/admin/pricing` — Sale prices, coupons, validity & usage limits.
- `/admin/inventory` — Variant stock, adjustments, thresholds, movement history.
- `/admin/orders` & `/admin/orders/[id]` — Filter, status transitions, invoice PDF, shipment booking.
- `/admin/customers`, `/admin/payments`, `/admin/shipping` — Profiles/notes, payment logs/refunds, NimbusPost settings/AWB/labels/tracking.
- `/admin/bulk-enquiries`, `/admin/cms`, `/admin/reviews`, `/admin/reports` (with CSV exports).
- `/admin/appearance` — **Section 20 Branding & Theme Editor:** Logo/favicon uploader (supports **PNG, WebP, and sanitized SVG**, plus ICO for favicons) + 12 named colour tokens with picker/HEX, contrast warning, live preview, draft/publish/reset, and version rollback.
- `/admin/settings`, `/admin/users` — Store settings, encrypted Razorpay/NimbusPost credentials (Owner only), staff RBAC, audit logs.

---

## 7. Database Design (MySQL + Prisma)

Using InnoDB tables with foreign keys, unique constraints (`sku`, `slug`, `order_number`, `provider_event_id`), `DECIMAL(12,2)` for all monetary columns, and UTC timestamps:

- **Auth & RBAC:** `users`, `roles`, `permissions`, `role_permissions`, `user_roles`, `sessions`, `password_reset_tokens`
- **Catalogue & Attributes:** `categories`, `professions`, `products`, `product_images`, `product_categories`, `product_professions`, `attributes`, `attribute_values`, `product_attributes`, `product_attribute_values`, `product_variants`, `variant_attribute_values`
- **Pricing & Inventory:** `price_rules`, `coupons`, `coupon_redemptions`, `inventory`, `stock_movements`, `inventory_reservations`
- **Customers & Cart:** `customers`, `customer_addresses`, `carts`, `cart_items`, `wishlists`, `wishlist_items`
- **Orders & Invoices:** `orders`, `order_items`, `order_item_customisations`, `order_status_history`, `invoices`
- **Payments & Shipping:** `payments`, `refunds`, `payment_webhook_events`, `pickup_addresses`, `shipments`, `shipment_events`
- **CMS, Reviews & Enquiries:** `banners`, `homepage_sections`, `pages`, `faqs`, `testimonials`, `reviews`, `bulk_enquiries`, `enquiry_notes`
- **Config, Branding & Audit:** `store_settings`, `integration_credentials`, `notification_logs`, `audit_logs`, `store_branding`, `store_theme_settings`, `branding_change_logs`

---

## 8. Key Workflows & State Machines

1. **Server-Validated Checkout & Idempotency:** Client sends `idempotencyKey`, `cartId`, `addressId`/payload, `couponCode`, `paymentMethod`, and `policyAccepted: true`. Backend runs inside a `prisma.$transaction`: revalidates variant active state & stock, recalculates unit/sale prices, validates coupon & COD eligibility, creates `orders` + `order_items` + `order_item_customisations` snapshots + `inventory_reservations`, and returns either a Razorpay order payload or a confirmed COD order.
2. **Razorpay Payment & Webhooks:** Backend creates Razorpay order via server-side SDK using decrypted `Key Secret`. Frontend opens Razorpay Checkout with public `Key ID`. Payment confirmation happens via **both** `/api/payments/razorpay/verify` (HMAC-SHA256 signature check) and `/api/webhooks/razorpay` (raw body signature check + `payment_webhook_events` unique `provider_event_id` deduplication).
3. **Separate Order & Payment States:**
   - `order_status`: `PENDING_PAYMENT` → `CONFIRMED` → `PROCESSING` → `READY_TO_SHIP` → `SHIPPED` → `DELIVERED` (plus `CANCELLATION_REQUESTED`, `CANCELLED`, `DELIVERY_EXCEPTION_RTO`).
   - `payment_status`: `PENDING`, `PAID`, `DUE` (for COD), `FAILED`, `REFUNDED`, `PARTIALLY_REFUNDED`. COD revenue is only recognised when reconciled.
4. **NimbusPost Shipping Adapter:** `ShippingProvider` interface abstracts `checkServiceability`, `bookShipment`, `cancelShipment`, `fetchLabel`, and `getTracking`. Booking stores `provider_shipment_id`, `awb`, `courier_name`, `tracking_url`, and `label_url`, then triggers dispatch email.
5. **Theme & Branding Layer (Section 20):** Default tokens use `#0B1F3A` (Midnight Navy), `#0F766E` (Clinical Teal), `#E6F4F1` (Soft Mint), `#FAFAF7` (Warm White), `#1F2937` (Charcoal), `#E07A5F` (Muted Coral). Root layout injects published `store_theme_settings` as CSS custom properties (`--color-primary`, etc.) mapped in Tailwind. Draft edits only render in `/admin/appearance` preview until explicitly published.

---

## 9. Security & Privacy Controls

- **Passwords & Sessions:** `Argon2id` hashing; `HttpOnly`, `Secure`, `SameSite=Lax` session cookies with DB-backed revocation.
- **Credentials at Rest:** `integration_credentials.encrypted_payload` encrypted with `AES-256-GCM` using `APP_ENCRYPTION_KEY` from environment variables; admin APIs always return masked values (`****1234`).
- **Uploads & Sanitization:** Validate MIME type, magic bytes, and file size; sanitize SVG uploads (strip `<script>`, `on*` handlers, external `<use>`); generate UUID object keys.
- **Rate Limiting:** Protect login, password reset, checkout, and bulk enquiry endpoints.

---

## 10. What's Left to the Builder & Open Client Inputs

- **Builder's Call:** Exact UI component breakdown based on the 3 Stitch prototypes, Prisma schema indexing details, PDF invoice template library (`pdfkit` or `@react-pdf/renderer`), and test fixture data for the 6 unconfirmed products.
- **Client Confirmation Needed Before Production Go-Live (non-blocking for build):** Final prices/sizes for items 1, 2, 6, 7, 8, 13; GST percentage/HSN rules; 12 scrub colour names; magnetic/glass surcharges; live Razorpay & NimbusPost credentials; Hostinger Node.js/MySQL plan limits verification.
