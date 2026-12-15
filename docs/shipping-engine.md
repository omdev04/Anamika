# Universal Multi-Provider Shipping Engine

## Overview
Anamika Garments uses a **provider-independent Universal Shipping Engine** (`src/modules/shipping/`) that decouples order management, checkout, and tracking from any single logistics provider.

- **Prepaid-Only Enforcement**: Only verified Razorpay `PAID` (`PaymentMethod.RAZORPAY`) orders are eligible for rate comparison and shipment booking. COD is completely excluded.
- **Credential Security**: Provider credentials are encrypted with **AES-256-GCM** (`src/lib/crypto.ts`) in `shipping_provider_configs` and are never exposed in frontend code or API responses.

---

## Architecture

### 1. Standardized Adapter Interface (`src/modules/shipping/provider.ts`)
Every carrier adapter implements `ShippingProviderAdapter` with explicit capability flags (`ProviderCapabilities`):
- `testConnection()`
- `checkServiceability(input)`
- `bookShipment(input)` / `generateAwb?(input)`
- `fetchLabel(input)`
- `generateManifest?(input)`
- `requestPickup?(input)`
- `getTracking(input)`
- `cancelShipment(input)`
- `handleNdr?(input)` / `initiateRto?(input)`

Unsupported operations throw `UnsupportedCapabilityError` cleanly.

### 2. Implemented Adapters (`src/modules/shipping/adapters/`)
| Adapter | File | Supported Capabilities |
| :--- | :--- | :--- |
| **NimbusPost** | `src/modules/shipping/nimbuspost.ts` | Auth test, Rate check, Book/AWB, Label, Manifest, Pickup, Track, Cancel, NDR |
| **Shiprocket v2** | `src/modules/shipping/adapters/shiprocket.ts` | Auth test, Rate check, Adhoc Order + Assign AWB, Label, Manifest, Pickup, Track, Cancel, NDR |
| **Custom / OpenAPI REST** | `src/modules/shipping/adapters/custom.ts` | Configurable Bearer / API Key / Basic auth, custom endpoint + dot-path mapping, OpenAPI 3.x JSON import (Delhivery, DTDC, Blue Dart, Xpressbees, or custom) |

### 3. Core Engine (`src/modules/shipping/engine.ts`)
- **`compareShippingRates()`**: Queries all enabled providers in parallel (`Promise.allSettled`). Partial provider failures are isolated and reported without blocking other carriers. Returns quotes sorted by lowest prepaid freight charge. **Never creates a shipment during rate calculation.**
- **`bookOrderShipment()`**: Requires explicit admin action, verifies `paymentMethod === "RAZORPAY"` and `paymentStatus === "PAID"`, prevents duplicate active shipments, persists internal `Shipment` + `ShipmentEvent`, updates `Order` to `SHIPPED`, and dispatches `ORDER_SHIPPED` email.
- **`executeShipmentLifecycleAction()`**: Runs `FETCH_LABEL`, `GENERATE_MANIFEST`, `REQUEST_PICKUP`, `SYNC_TRACKING`, `CANCEL`, `NDR`, and `RTO` against the shipment's linked provider (never auto-switching providers).
- **`processUniversalShippingWebhook()`**: Verifies signatures/tokens at `/api/webhooks/shipping/[providerId]` and prevents duplicate tracking events via `ShipmentEvent` `(shipmentId, eventHash)` unique constraint.

---

## Admin Panel Usage (`/admin/shipping`)
1. **Shipping Providers**: Add multiple providers (Sandbox/Production), run **Test API**, toggle Enable/Disable, set Default, or import an OpenAPI 3.x JSON spec.
2. **Rate Compare & Book**: Pick a paid prepaid order + warehouse + package dimensions → **Compare Live Prepaid Rates** → auto-selects lowest rate (or manually override) → **Confirm & Book Shipment**.
3. **Shipments**: Download Labels, generate Manifests, request Pickups, sync Tracking, trigger NDR reattempt, or Cancel eligible shipments.
4. **Pickup Warehouses**: Manage origin warehouse addresses.
