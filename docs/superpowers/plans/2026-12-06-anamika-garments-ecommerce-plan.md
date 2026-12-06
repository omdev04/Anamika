# Anamika Garments E-Commerce Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the complete, 100% mobile-responsive Anamika Garments e-commerce storefront, `/admin` dashboard (17 modules including Section 20 Branding/Theme Editor), Razorpay & COD checkout, NimbusPost shipping integration, GST PDF invoicing, and MySQL/Prisma backend.

**Architecture:** Unified Next.js App Router + TypeScript full-stack monolith running as a single Node.js process (Hostinger shared-hosting compatible) with modular domain services in `src/modules/*`, Prisma ORM on MySQL (InnoDB), Cloudflare R2 media adapter, and CSS custom-property theming driven by published database tokens.

**Tech Stack:** Next.js 15 (App Router), TypeScript, Tailwind CSS, Prisma ORM (MySQL), Vitest (unit/integration tests), Playwright (mobile & desktop E2E), Razorpay Node SDK, Nodemailer (SMTP), PDFKit, Zod.

**Spec:** [2026-12-06-anamika-garments-ecommerce-design.md](file:///d:/Codozent%20project/Anamika%20Project/docs/superpowers/specs/2026-12-06-anamika-garments-ecommerce-design.md)

## Global Constraints
- Single Node.js process; no mandatory Redis, Docker, or persistent background workers on boot.
- All monetary columns use `DECIMAL(12,2)` in MySQL; all timestamps stored in UTC; never trust browser-submitted prices, discounts, shipping, or totals.
- Default palette: Midnight Navy `#0B1F3A`, Clinical Teal `#0F766E`, Soft Mint `#E6F4F1`, Warm White `#FAFAF7`, Charcoal `#1F2937`, Muted Coral `#E07A5F` (offers/badges only); fonts: `Poppins`, `Lato`, `Spline Sans Mono`.
- 100% mobile-responsive across 375px mobile, 768px tablet, and 1280px+ desktop on both storefront and `/admin` (44px+ touch targets, mobile drawers, responsive tables).
- Mandatory notice on product pages and checkout: *"No replacement or return. Please check the size chart before ordering."* with `policy_version` and `policy_accepted_at` persisted on every order.
- Logo/favicon uploads support **PNG, WebP, and sanitized SVG** (plus ICO for favicons); never interpret admin theme values as raw CSS/HTML/JS.
- Soft-delete/archive only for products, categories, attribute values, and users referenced by historical orders.

## Review Focus
- **Double-submit / concurrent checkout on low stock:** Two simultaneous checkout requests for the last 1 unit in stock must allow exactly one to succeed and return `409 Conflict` to the second without negative inventory.
- **Out-of-order or duplicate Razorpay webhooks:** Receiving `payment.captured` twice or after `/api/payments/razorpay/verify` must be idempotent via `provider_event_id` unique constraint and never double-deduct stock or double-send confirmation emails.
- **SVG XSS & oversized/spoofed file upload in Appearance:** Uploading an `.svg` containing `<script>` or `onload=` or a `.png` with mismatched magic bytes must be rejected or stripped before saving to storage.
- **Personalised Name Plate COD bypass:** A cart containing any personalised Name Plate must disable COD in UI and reject `paymentMethod: "COD"` on the server even if forged via API.
- **Mobile viewport overflow & unreachable admin actions:** Tables (orders, variants, inventory) and modals (size chart, filters, theme editor) at `375px` width must not cause horizontal page overflow or clip primary action buttons.

---

### Task 1: Project Scaffolding, Theme Token Layer & Test Harnesses

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `tailwind.config.ts`, `vitest.config.ts`, `playwright.config.ts`, `.env.example`
- Create: `src/app/globals.css`, `src/app/layout.tsx`
- Test: `tests/unit/theme-tokens.test.ts`

**Interfaces:**
- Produces: `DEFAULT_THEME_TOKENS` (`Record<ThemeTokenKey, string>`), `themeTokensToCssVars(tokens)` in `src/modules/branding/tokens.ts`

- [ ] **Step 1: Initialize Next.js + TypeScript + Tailwind + Vitest + Playwright workspace**
  Run `npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --no-import-alias` (or scaffold `package.json` with `next`, `react`, `prisma`, `@prisma/client`, `zod`, `nodemailer`, `pdfkit`, `razorpay`, `vitest`, `@playwright/test`, `lucide-react`).
- [ ] **Step 2: Write failing test for CSS token mapping**
  In `tests/unit/theme-tokens.test.ts`, assert `themeTokensToCssVars(DEFAULT_THEME_TOKENS)` outputs `--color-primary: #0B1F3A`, `--color-secondary: #0F766E`, `--color-surface-mint: #E6F4F1`, `--color-bg: #FAFAF7`, `--color-text: #1F2937`, `--color-accent: #E07A5F` and rejects non-hex values.
- [ ] **Step 3: Run test to verify failure**
  Run: `npx vitest run tests/unit/theme-tokens.test.ts` -> Expected: FAIL (`Cannot find module`).
- [ ] **Step 4: Implement `src/modules/branding/tokens.ts`, `tailwind.config.ts`, `src/app/globals.css`, and `src/app/layout.tsx`**
  Wire Google Fonts (`Poppins`, `Lato`, `Spline Sans Mono`), Tailwind CSS variable mapping, and default tokens matching `anamika_garments_design_system.md` prose.
- [ ] **Step 5: Run test & build check**
  Run: `npx vitest run tests/unit/theme-tokens.test.ts` -> Expected: PASS.
- [ ] **Step 6: Commit**
  `git add -A && git commit -m "chore: scaffold Next.js app with theme tokens and test setup"`

---

### Task 2: MySQL Prisma Schema, Migrations & Seed Data

**Files:**
- Create: `prisma/schema.prisma`, `prisma/seed.ts`, `src/lib/db.ts`
- Test: `tests/integration/db-schema.test.ts`

**Interfaces:**
- Consumes: `DEFAULT_THEME_TOKENS` from Task 1
- Produces: `prisma` singleton (`src/lib/db.ts`), all 39 MySQL InnoDB models (`User`, `Role`, `Permission`, `Product`, `ProductVariant`, `Attribute`, `AttributeValue`, `Inventory`, `Order`, `OrderItem`, `OrderItemCustomisation`, `Invoice`, `Payment`, `PaymentWebhookEvent`, `Shipment`, `StoreBranding`, `StoreThemeSettings`, `BrandingChangeLog`, `BulkEnquiry`, `StoreSetting`, etc.)

- [ ] **Step 1: Write failing schema validation test**
  In `tests/integration/db-schema.test.ts`, assert `prisma.product.fields` / `Decimal` money precision and unique constraints (`sku`, `slug`, `orderNumber`, `providerEventId`) exist in generated Prisma client.
- [ ] **Step 2: Author `prisma/schema.prisma` with `provider = "mysql"`**
  Include all 14 domains from Spec Section 7, `DECIMAL(12,2)` for all money fields, `UTC` `DateTime` defaults, `archivedAt` for soft-delete, and `@@index` on `status`, `categoryId`, `orderStatus`, `awb`, `sku`.
- [ ] **Step 3: Author `prisma/seed.ts`**
  Seed 6 RBAC roles + permissions, default `Owner` account, 6 categories, 6 professions, reusable attributes (Size, Colour with HEX, Material, Fitting), the 15 initial products from Blueprint Section 6 (drafting the 6 "to confirm" items, publishing confirmed ones like Scrub Suit & Nursing Uniforms), 11 Name Plate category-colour mappings, default `store_settings`, and default `store_branding` + `store_theme_settings`.
- [ ] **Step 4: Validate schema & run test**
  Run: `npx prisma validate && npx prisma generate && npx vitest run tests/integration/db-schema.test.ts` -> Expected: PASS.
- [ ] **Step 5: Commit**
  `git add prisma src/lib/db.ts tests/integration/db-schema.test.ts && git commit -m "feat: add MySQL Prisma schema and seed data"`

---

### Task 3: Security Primitives, Storage Adapter & Upload Validator (PNG + SVG + WebP)

**Files:**
- Create: `src/lib/crypto.ts`, `src/lib/storage.ts`, `src/lib/rate-limit.ts`, `src/lib/upload-validator.ts`
- Test: `tests/unit/crypto-and-upload.test.ts`

**Interfaces:**
- Produces: `hashPassword(pw)`, `verifyPassword(pw, hash)` (Node `crypto.scrypt`), `encryptSecret(plain)`, `decryptSecret(payload)` (`AES-256-GCM`), `validateAndSanitizeUpload(file, kind: 'logo' | 'favicon' | 'product')`, `storageAdapter.putObject(key, buffer, contentType)`

- [ ] **Step 1: Write failing unit tests**
  In `tests/unit/crypto-and-upload.test.ts`:
  - `encryptSecret` / `decryptSecret` round-trips and fails on tampered auth tag.
  - `validateAndSanitizeUpload` accepts valid PNG magic bytes, valid WebP, and valid SVG; strips `<script>`/`onload=` from SVG; rejects `.exe`/spoofed PNG magic bytes and files > 2MB.
- [ ] **Step 2: Run test to verify failure**
  Run: `npx vitest run tests/unit/crypto-and-upload.test.ts` -> Expected: FAIL.
- [ ] **Step 3: Implement `crypto.ts`, `upload-validator.ts`, `storage.ts` (R2 S3-compatible + local `/public/uploads` fallback), and `rate-limit.ts`**
- [ ] **Step 4: Run test to verify pass**
  Run: `npx vitest run tests/unit/crypto-and-upload.test.ts` -> Expected: PASS.
- [ ] **Step 5: Commit**
  `git add src/lib tests/unit/crypto-and-upload.test.ts && git commit -m "feat: add scrypt auth crypto, AES-256-GCM secrets, R2 storage, and PNG/SVG upload sanitizer"`

---

### Task 4: Authentication, Sessions & Backend RBAC Guards

**Files:**
- Create: `src/modules/auth/session.ts`, `src/modules/auth/rbac.ts`, `src/app/api/auth/login/route.ts`, `src/app/api/auth/register/route.ts`, `src/app/api/auth/logout/route.ts`, `src/app/api/auth/reset-password/route.ts`
- Test: `tests/unit/rbac.test.ts`

**Interfaces:**
- Consumes: `hashPassword`, `verifyPassword` (Task 3), `prisma` (Task 2)
- Produces: `getSessionUser()`, `requireRole(allowedRoles)`, `requirePermission(perm)`

- [ ] **Step 1: Write failing RBAC & session tests**
  Assert `Read-only Analyst` is denied `products:write` and `branding:write`, `Branding Manager` can access `branding:write` but not `credentials:write`, and revoked sessions return `401`.
- [ ] **Step 2: Run test to verify failure**
  Run: `npx vitest run tests/unit/rbac.test.ts` -> Expected: FAIL.
- [ ] **Step 3: Implement DB-backed `HttpOnly`/`SameSite=Lax` session cookies, login/register/reset routes with rate limiting, and `requireRole` / `requirePermission` guards**
- [ ] **Step 4: Run test to verify pass**
  Run: `npx vitest run tests/unit/rbac.test.ts` -> Expected: PASS.
- [ ] **Step 5: Commit**
  `git add src/modules/auth src/app/api/auth tests/unit/rbac.test.ts && git commit -m "feat: implement session auth and 6-role RBAC guards"`

---

### Task 5: Catalogue, Attributes, Variant Matrix & Inventory Services

**Files:**
- Create: `src/modules/catalogue/service.ts`, `src/modules/attributes/service.ts`, `src/modules/inventory/service.ts`
- Create: `src/app/api/products/route.ts`, `src/app/api/products/[slug]/route.ts`, `src/app/api/admin/products/route.ts`, `src/app/api/admin/attributes/route.ts`
- Test: `tests/unit/catalogue-variants.test.ts`

**Interfaces:**
- Consumes: `prisma` (Task 2), `requirePermission` (Task 4)
- Produces: `queryStorefrontProducts(filters)`, `getProductDetailBySlug(slug)`, `generateVariantMatrix(productId, attributeValueIds)`, `adjustInventory(variantId, delta, reason, actorId)`

- [ ] **Step 1: Write failing tests for variant matrix & search filters**
  Assert `generateVariantMatrix` prevents duplicate attribute combinations and enforces unique SKU; assert `queryStorefrontProducts` excludes `draft`/`archived` products and filters by `category`, `profession`, `size`, `colour`, `material`, and price range.
- [ ] **Step 2: Run test to verify failure**
  Run: `npx vitest run tests/unit/catalogue-variants.test.ts` -> Expected: FAIL.
- [ ] **Step 3: Implement catalogue, attribute, and inventory services + public/admin API routes**
- [ ] **Step 4: Run test to verify pass**
  Run: `npx vitest run tests/unit/catalogue-variants.test.ts` -> Expected: PASS.
- [ ] **Step 5: Commit**
  `git add src/modules/catalogue src/modules/attributes src/modules/inventory src/app/api/products src/app/api/admin tests/unit/catalogue-variants.test.ts && git commit -m "feat: add catalogue, variant matrix, and inventory services"`

---

### Task 6: Mobile-First Customer Storefront UI (Core Pages)

**Files:**
- Create: `src/components/storefront/Header.tsx`, `src/components/storefront/Footer.tsx`, `src/components/storefront/ProductCard.tsx`, `src/components/storefront/FilterDrawer.tsx`, `src/components/storefront/VariantSelector.tsx`, `src/components/storefront/SizeChartModal.tsx`
- Create: `src/app/(storefront)/page.tsx`, `src/app/(storefront)/shop/page.tsx`, `src/app/(storefront)/category/[slug]/page.tsx`, `src/app/(storefront)/profession/[slug]/page.tsx`, `src/app/(storefront)/product/[slug]/page.tsx`, `src/app/(storefront)/size-chart/page.tsx`, `src/app/(storefront)/about/page.tsx`, `src/app/(storefront)/contact/page.tsx`, `src/app/(storefront)/faq/page.tsx`, `src/app/(storefront)/policies/[slug]/page.tsx`
- Test: `tests/e2e/storefront-responsive.spec.ts`

**Interfaces:**
- Consumes: `queryStorefrontProducts`, `getProductDetailBySlug` (Task 5), `DEFAULT_THEME_TOKENS` / published branding (Task 1)

- [ ] **Step 1: Write failing Playwright responsive layout test**
  In `tests/e2e/storefront-responsive.spec.ts`, verify `/`, `/shop`, and `/product/[slug]` at `375x812` (mobile) and `1280x800` (desktop): zero horizontal overflow (`scrollWidth <= clientWidth`), mobile filter drawer opens, variant selection updates SKU/price, and no-return notice is visible.
- [ ] **Step 2: Implement responsive storefront components & pages**
  Port layout structure and visual hierarchy from the 3 Stitch prototypes (`anamika_garments_home_storefront`, `anamika_garments_shop_all`, `anamika_garments_product_detail`) using CSS theme variables, `44px+` mobile tap targets, sticky mobile CTA bar on product detail, and dynamic CMS sections.
- [ ] **Step 3: Run Playwright test**
  Run: `npx playwright test tests/e2e/storefront-responsive.spec.ts` -> Expected: PASS.
- [ ] **Step 4: Commit**
  `git add src/components/storefront "src/app/(storefront)" tests/e2e/storefront-responsive.spec.ts && git commit -m "feat: build mobile-responsive customer storefront pages"`

---

### Task 7: Name Plate Personalisation Configurator & Surcharge Engine

**Files:**
- Create: `src/modules/catalogue/nameplate.ts`, `src/app/api/name-plates/quote/route.ts`, `src/app/(storefront)/name-plates/page.tsx`, `src/components/storefront/NamePlateConfigurator.tsx`
- Test: `tests/unit/nameplate.test.ts`

**Interfaces:**
- Consumes: `store_settings` (11 category-colour mappings, surcharges, char limits)
- Produces: `calculateNamePlatePrice(config)`, `validateNamePlateInput(input)`

- [ ] **Step 1: Write failing unit tests for Name Plate pricing & colour mapping**
  Assert `Doctor` maps to `Black`, `SN` to `Blue`, `Student` to `White`; assert `Brass Coated` (350) + `Magnetic` + `Glass Shield` computes exact server total; assert exceeding character limits or blank name fails validation.
- [ ] **Step 2: Run test to verify failure**
  Run: `npx vitest run tests/unit/nameplate.test.ts` -> Expected: FAIL.
- [ ] **Step 3: Implement `nameplate.ts`, quote API, and mobile-responsive `/name-plates` live preview configurator**
- [ ] **Step 4: Run test to verify pass**
  Run: `npx vitest run tests/unit/nameplate.test.ts` -> Expected: PASS.
- [ ] **Step 5: Commit**
  `git add src/modules/catalogue/nameplate.ts src/app/api/name-plates "src/app/(storefront)/name-plates" src/components/storefront/NamePlateConfigurator.tsx tests/unit/nameplate.test.ts && git commit -m "feat: add Name Plate personalisation configurator and surcharge engine"`

---

### Task 8: Cart, Server-Side Checkout, Idempotency & Stock Reservation

**Files:**
- Create: `src/modules/cart/service.ts`, `src/modules/checkout/service.ts`, `src/modules/orders/state-machine.ts`
- Create: `src/app/api/cart/route.ts`, `src/app/api/checkout/route.ts`, `src/app/(storefront)/cart/page.tsx`, `src/app/(storefront)/checkout/page.tsx`
- Test: `tests/unit/checkout.test.ts`

**Interfaces:**
- Consumes: `calculateNamePlatePrice` (Task 7), `prisma` (Task 2)
- Produces: `recalculateCart(cartId, couponCode, stateCode)`, `placeOrder(input)` (transactional, idempotent), `transitionOrderStatus(orderId, nextStatus, actor)`

- [ ] **Step 1: Write failing tests for checkout rules & concurrency**
  Assert: (a) browser-supplied price is ignored; (b) `policyAccepted: false` is rejected; (c) duplicate `idempotencyKey` returns existing order; (d) cart with personalised Name Plate rejects `paymentMethod: "COD"`; (e) GST CGST+SGST vs IGST split is computed accurately when enabled; (f) invalid order status transitions throw.
- [ ] **Step 2: Run test to verify failure**
  Run: `npx vitest run tests/unit/checkout.test.ts` -> Expected: FAIL.
- [ ] **Step 3: Implement cart, transactional checkout with `inventory_reservations`, order state machine, and mobile-responsive `/cart` & `/checkout` pages (including optional GSTIN & guest email/phone)**
- [ ] **Step 4: Run test to verify pass**
  Run: `npx vitest run tests/unit/checkout.test.ts` -> Expected: PASS.
- [ ] **Step 5: Commit**
  `git add src/modules/cart src/modules/checkout src/modules/orders src/app/api/cart src/app/api/checkout "src/app/(storefront)/cart" "src/app/(storefront)/checkout" tests/unit/checkout.test.ts && git commit -m "feat: implement server-validated cart, checkout, and order state machine"`

---

### Task 9: Razorpay Payments, Webhooks & Order Success

**Files:**
- Create: `src/modules/payments/razorpay.ts`, `src/app/api/payments/razorpay/verify/route.ts`, `src/app/api/webhooks/razorpay/route.ts`, `src/app/(storefront)/order-success/[orderNumber]/page.tsx`
- Test: `tests/unit/razorpay-webhook.test.ts`

**Interfaces:**
- Consumes: `decryptSecret` (Task 3), `transitionOrderStatus` (Task 8)
- Produces: `createRazorpayOrder(order)`, `verifyRazorpaySignature(params)`, `handleRazorpayWebhook(rawBody, signature)`

- [ ] **Step 1: Write failing tests for signature & idempotent webhook handling**
  Assert invalid HMAC signature returns `400`; valid `payment.captured` transitions `PENDING_PAYMENT -> CONFIRMED` and `paymentStatus -> PAID`; duplicate `provider_event_id` is ignored idempotently without re-running side effects.
- [ ] **Step 2: Run test to verify failure**
  Run: `npx vitest run tests/unit/razorpay-webhook.test.ts` -> Expected: FAIL.
- [ ] **Step 3: Implement Razorpay adapter, raw-body webhook handler, verification endpoint, and `/order-success/[orderNumber]`**
- [ ] **Step 4: Run test to verify pass**
  Run: `npx vitest run tests/unit/razorpay-webhook.test.ts` -> Expected: PASS.
- [ ] **Step 5: Commit**
  `git add src/modules/payments src/app/api/payments src/app/api/webhooks "src/app/(storefront)/order-success" tests/unit/razorpay-webhook.test.ts && git commit -m "feat: add Razorpay server-side integration and idempotent webhooks"`

---

### Task 10: NimbusPost Shipping, Cron Sync, GST PDF Invoices & Email Notifications

**Files:**
- Create: `src/modules/shipping/provider.ts`, `src/modules/shipping/nimbuspost.ts`, `src/modules/invoices/pdf.ts`, `src/modules/notifications/email.ts`
- Create: `src/app/api/cron/sync-tracking/route.ts`, `src/app/api/cron/expire-reservations/route.ts`, `src/app/api/orders/[orderNumber]/invoice/route.ts`, `src/app/api/webhooks/nimbuspost/route.ts`
- Test: `tests/unit/shipping-and-invoice.test.ts`

**Interfaces:**
- Consumes: `decryptSecret`, `storageAdapter` (Task 3), `prisma` (Task 2)
- Produces: `ShippingProvider` interface, `NimbusPostProvider`, `getOrGenerateInvoicePdf(orderId)`, `sendOrderEmail(type, order)`

- [ ] **Step 1: Write failing tests for invoice immutability, shipping adapter & reservation expiry**
  Assert `getOrGenerateInvoicePdf` reads `order_items` snapshots (unaffected by later product price edits) and caches PDF key in `invoices`; assert `expire-reservations` releases expired `inventory_reservations` back to `available_quantity`.
- [ ] **Step 2: Run test to verify failure**
  Run: `npx vitest run tests/unit/shipping-and-invoice.test.ts` -> Expected: FAIL.
- [ ] **Step 3: Implement `ShippingProvider`, `NimbusPostProvider`, `PDFKit` GST invoice generator, `Nodemailer` SMTP + delivery log retries, and secret-protected `/api/cron/*` routes**
- [ ] **Step 4: Run test to verify pass**
  Run: `npx vitest run tests/unit/shipping-and-invoice.test.ts` -> Expected: PASS.
- [ ] **Step 5: Commit**
  `git add src/modules/shipping src/modules/invoices src/modules/notifications src/app/api/cron src/app/api/orders src/app/api/webhooks/nimbuspost tests/unit/shipping-and-invoice.test.ts && git commit -m "feat: add NimbusPost shipping adapter, GST PDF invoices, email logs, and cron endpoints"`

---

### Task 11: Customer Account, Guest Order Tracking, Bulk Enquiries & CMS

**Files:**
- Create: `src/modules/cms/service.ts`, `src/modules/bulk-enquiries/service.ts`
- Create: `src/app/(storefront)/account/page.tsx`, `src/app/(storefront)/account/orders/[orderNumber]/page.tsx`, `src/app/(storefront)/track-order/page.tsx`, `src/app/(storefront)/bulk-orders/page.tsx`, `src/app/api/bulk-enquiries/route.ts`, `src/app/api/orders/[orderNumber]/cancel/route.ts`
- Test: `tests/unit/account-and-bulk.test.ts`

**Interfaces:**
- Consumes: `getSessionUser` (Task 4), `transitionOrderStatus` (Task 8), `sendOrderEmail` (Task 10)

- [ ] **Step 1: Write failing tests for guest tracking token, cancellation eligibility & bulk enquiry**
  Assert guest order access rejects invalid signature token; cancellation request is allowed in `CONFIRMED`/`PROCESSING` (unless item is personalised Name Plate in production) and rejected in `SHIPPED`; bulk enquiry saves to DB and logs admin notification.
- [ ] **Step 2: Run test to verify failure**
  Run: `npx vitest run tests/unit/account-and-bulk.test.ts` -> Expected: FAIL.
- [ ] **Step 3: Implement CMS service, bulk enquiry service, and mobile-responsive account, guest tracking, and bulk-orders pages**
- [ ] **Step 4: Run test to verify pass**
  Run: `npx vitest run tests/unit/account-and-bulk.test.ts` -> Expected: PASS.
- [ ] **Step 5: Commit**
  `git add src/modules/cms src/modules/bulk-enquiries "src/app/(storefront)/account" "src/app/(storefront)/track-order" "src/app/(storefront)/bulk-orders" src/app/api/bulk-enquiries src/app/api/orders tests/unit/account-and-bulk.test.ts && git commit -m "feat: add customer account, guest tracking, bulk enquiries, and CMS"`

---

### Task 12: Responsive `/admin` Dashboard (All 17 Modules & Section 20 Appearance Editor)

**Files:**
- Create: `src/modules/branding/service.ts`, `src/modules/reports/service.ts`, `src/modules/audit/service.ts`
- Create: `src/components/admin/AdminShell.tsx` (collapsible mobile drawer + desktop sidebar), `src/components/admin/DataTable.tsx` (responsive card/scroll view)
- Create: `src/app/admin/page.tsx` + routes for `products`, `categories`, `attributes`, `pricing`, `inventory`, `orders`, `customers`, `payments`, `shipping`, `bulk-enquiries`, `cms`, `reviews`, `reports`, `appearance`, `settings`, `users`
- Create: `src/app/api/admin/branding/route.ts`, `src/app/api/admin/reports/export/route.ts`, `src/app/api/admin/settings/credentials/route.ts`
- Test: `tests/unit/branding-and-admin.test.ts`, `tests/e2e/admin-responsive.spec.ts`

**Interfaces:**
- Consumes: `requirePermission` (Task 4), `validateAndSanitizeUpload` (Task 3), `encryptSecret` (Task 3), `themeTokensToCssVars` (Task 1)

- [ ] **Step 1: Write failing tests for Section 20 Branding Editor & Admin RBAC**
  Assert saving a draft theme does NOT change the public storefront `getPublishedTheme()`; publishing creates a new version + `branding_change_logs` entry + revalidates cache; rollback restores previous version; `credentials` API returns masked secrets only (`****`) and rejects non-Owner roles.
- [ ] **Step 2: Run unit test to verify failure**
  Run: `npx vitest run tests/unit/branding-and-admin.test.ts` -> Expected: FAIL.
- [ ] **Step 3: Implement `branding/service.ts`, `reports/service.ts` (with CSV export), `audit/service.ts`, `AdminShell` (mobile drawer), and all `/admin/*` module pages**
- [ ] **Step 4: Run unit & Playwright mobile admin tests**
  Run: `npx vitest run && npx playwright test` -> Expected: ALL PASS (zero mobile horizontal overflow at `375px` across storefront and `/admin`).
- [ ] **Step 5: Commit**
  `git add src/modules/branding src/modules/reports src/modules/audit src/components/admin src/app/admin src/app/api/admin tests/ && git commit -m "feat: add responsive admin dashboard, Section 20 branding editor, and reports"`
