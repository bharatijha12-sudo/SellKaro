# SellKaro — Repository & Integration Audit

**Audit Date:** 2026-12-12  
**Tagline:** *"Buy with confidence. Sell with evidence."*  
**Workspace Path:** `SellKaro-main/`

---

## 1. Existing Architecture Overview

The repository is structured as a 4-module monorepo inside `SellKaro-main/`:

| Module | Stack | Current State |
|---|---|---|
| `frontend/` | React 18, TypeScript, Vite 6, Tailwind CSS 3, React Router v7, Lucide, Leaflet, `qrcode.react` | Polished initial UI shell running exclusively on isolated in-memory mocks (`src/mocks/*`); `VITE_API_BASE_URL` unset; several required pages and wizard steps missing. |
| `backend/` | Node.js (CommonJS), Express 5, Prisma 6, PostgreSQL, Zod, `bcryptjs`, `jsonwebtoken`, `helmet`, `morgan` | Partial Phase 1–3 APIs (`/health`, `/api/auth/*`, `/api/listings/*`, `/api/products/:id`, `/api/services/*`). Missing uploads, orders, cart/wishlist, addresses, AI QuickCheck bridge, condition reports, blockchain integration, disputes, and admin endpoints. |
| `blockchain/` | Solidity `0.8.28`, Hardhat `2.30.0`, Hardhat Toolbox (`ethers` v6) | Complete, well-tested smart contract suite (`SellKaroAccess`, `IdentityRegistry`, `ProductRegistry`, `TransactionRegistry`, `DisputeRegistry`) + deployment scripts & ABIs in `deployments/`. `node_modules` not yet installed. |
| `ai-service/` | Python 3.11, FastAPI, Pydantic v2, OpenCV (`opencv-python-headless`), Pillow, `httpx`, `pytest` | Complete OpenCV media validation + `OfflineFallbackProvider` + optional `GeminiVisionProvider` + deterministic review escalation. Python dependencies not yet installed in a venv; category enum missing 5+ required electronics categories. |

---

## 2. Existing Implemented Features (Verified by Inspection)

### Frontend (`frontend/`)
- **Design tokens & primitives:** `src/styles/tokens.css`, `src/styles/index.css`, `Button`, `Badge`, `Input`/`Select`/`TextArea`, `Modal`, `Toast`, `Skeleton`, `ProductCard`, `ServiceCard`, `EmptyState`, `ErrorState`, `LoadingState`.
- **Layouts & Navigation:** `PublicLayout`, `BuyerLayout`, `SellerLayout`, `AdminLayout`, `Header`, `Footer`, `AccountNav`.
- **Pages:** `HomePage`, `SearchPage`, `ProductDetailPage`, `ServiceDetailPage`, `SellerProfilePage`, `LoginPage`, `RegisterPage`, `BuyerDashboardPage`, `CheckoutPage` (with Leaflet `AddressMapPicker`), `OrderTrackingPage` (with demo OTP `4829`), `SellerDashboardPage`, `ListingWizardPage` (3-step mock wizard), `QuickCheckPage`, `ConditionReportPage`, `VerificationPage` (`qrcode.react`), `DisputePage`, `AdminDashboardPage`, `NotFoundPage`.
- **Checks:** `npm run lint` (`tsc --noEmit`) passes; `vitest run` runs 9 component tests in `tests/app.test.tsx`.

### Backend (`backend/`)
- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` with `bcryptjs` hashing, JWT bearer auth, timing-safe login dummy hash comparison, and Zod validation.
- **Marketplace:** `GET/POST /api/listings`, `GET/PATCH/DELETE /api/listings/:id`, `GET /api/products/:id`, `GET/POST/PATCH /api/services` with pagination, search, price/category/condition filtering, draft isolation, and ownership checks.
- **Health:** `GET /health` and `GET /api/health` checking database connectivity.

### Blockchain (`blockchain/`)
- `IdentityRegistry.sol`: Non-PII credential commitments (`Unverified`, `Pending`, `Active`, `Revoked`), expiry, approve/revoke/renew.
- `ProductRegistry.sol`: SHA-256 report hash anchoring (`Active`, `HumanReview`, `Superseded`, `Revoked`), `verifyReportHash`, `supersedeReport`, `approveHumanReview`, `revokeReport`.
- `TransactionRegistry.sol`: Order/milestone lifecycle (`Placed` -> `SellerConfirmed` -> `InProgress` -> `DeliveredOrSubmitted` -> `Completed` | `Disputed`), handover OTP commitment hash.
- `DisputeRegistry.sol`: `openDispute` (atomically marks order disputed in `TransactionRegistry`), `markUnderReview`, `appendEvidenceHash`, `resolveDispute` (human reviewer only).
- `scripts/deploy-local.js`, `scripts/seed-demo.js`, `deployments/localhost.json`, `deployments/abi/*.json`.

### AI Service (`ai-service/`)
- `GET /health`
- `POST /api/v1/quickcheck/validate-media` & `/validate-media-upload` (OpenCV Laplacian blur, brightness, HSV glare, resolution, dHash duplicate detection, MP4 keyframe extraction).
- `POST /api/v1/quickcheck/analyze` (`OfflineFallbackProvider` + optional `GeminiVisionProvider` + `consistency.py` + `scoring.py`).

---

## 3. Missing Features & Gaps

### A. Critical Environment & Boot Blockers
1. `backend/.env` contains `JWT_SECRET=REPLACE_WITH_A_LONG_RANDOM_SECRET` and placeholder `DATABASE_URL`, causing `src/config/env.js` to throw immediately on startup.
2. PostgreSQL is **not installed or running** in the current local Windows environment (`localhost:5432` closed, `psql` missing, `docker` missing). While Prisma + PostgreSQL must remain the primary schema/persistence target, a clearly labelled local persistence adapter (`LOCAL_DEMO_DB` using local file/SQLite storage) is required so the live Express backend runs and persists data without PostgreSQL during local hackathon demos.
3. `blockchain/node_modules` and `ai-service/.venv` are not installed.
4. `frontend/public/images/*` only contains 4 tiny low-res placeholder JPEGs (3–8 KB each), leaving most required electronics categories without dedicated photography.

### B. Broken / Mismatched API Contracts (Frontend ↔ Backend)
1. **Response Envelope Mismatch:** Backend returns `{ success, message, data: { ... } }`; frontend `apiClient.ts` expects raw entity objects/arrays (`MarketplaceListing[]`, `ProductListing`, `AuthSession`).
2. **Auth Contract Mismatch:** Backend `/api/auth/login` expects `{ email, password }` and `/register` expects `{ name, email, password, phone? }`. Frontend `authService.ts` sends `{ role, emailOrMobile }` and `{ name, city, role, otpVerifiedDemo }`, and has no JWT persistence (`Authorization: Bearer <token>` is never attached in `apiClient.ts`).
3. **Listing Schema Mismatch:** Backend Prisma `Listing` only stores `id, title, description, price, type, status, category, location, images, condition, brand, model, ownerId` and lacks `variant`, `knownDefects`, `accessories`, `specs`, `batteryHealth`, `sellerCredentialId`, `sellerCredentialStatus`, `reportId`, `reportStatus`. Frontend also sends `'Like New' | 'Very Good' | 'Good' | 'Fair'` while Prisma `ProductCondition` enum uses `NEW | LIKE_NEW | GOOD | FAIR | POOR`.
4. **Write Endpoints Unused:** Frontend `listingService.createProductListing`, `orderService`, `trustService` write only to local JS variables in memory instead of calling backend REST endpoints.

### C. Missing Backend Modules & Routes
- **Uploads:** `POST /api/uploads` (multipart image/video evidence upload via `multer` to `backend/uploads/`, served statically).
- **Onboarding & Identity:** Demo OTP send/verify (`/api/auth/otp/send`, `/api/auth/otp/verify`), role/location/profile update (`/api/auth/profile`), demo KYC submission (`/api/auth/kyc`), public seller profiles (`/api/sellers/:id`).
- **Wishlist, Cart & Addresses:** Persistent user wishlist (`/api/wishlist`), cart (`/api/cart`), saved addresses with PIN serviceability (`/api/addresses`).
- **AI QuickCheck & Condition Reports:** `POST /api/quickcheck/analyze` (bridges to Python FastAPI AI service with honest offline fallback), `GET/POST /api/reports`, `GET /api/reports/:id`, canonical SHA-256 hashing.
- **Blockchain Integration (`ethers` v6):** Server-side operator/reviewer relayer service (`backend/src/services/blockchain.service.js`) connecting to Hardhat RPC (`http://127.0.0.1:8545`) using `blockchain/deployments/localhost.json` ABIs to register credentials, anchor report hashes, record order milestones, open/resolve disputes, and verify hashes (`GET /api/verify/:id`, `GET /api/blockchain/status`).
- **Orders & Delivery OTP:** `GET/POST /api/orders`, `GET /api/orders/:id`, `PATCH /api/orders/:id/status` (seller confirm/dispatch/deliver), `POST /api/orders/:id/confirm-delivery` (delivery OTP check + `TransactionRegistry` completion).
- **Disputes & Admin:** `GET/POST /api/disputes`, `GET /api/admin/overview`, `PATCH /api/admin/reports/:id/review`, `PATCH /api/admin/kyc/:userId`, `PATCH /api/admin/credentials/:credentialId/revoke`, `PATCH /api/admin/disputes/:id/resolve`, `PATCH /api/admin/listings/:id/flag`.

### D. Missing / Incomplete Frontend Pages & Flows
1. **Electronics Category Coverage:** Prompt mandates 10 electronics categories (`Smartphones`, `Laptops`, `Tablets`, `Smartwatches`, `Earbuds and headphones`, `Cameras`, `Gaming consoles`, `Speakers`, `Monitors`, `Computer accessories`); currently only 5 exist (`Audio & Studio` instead of `Earbuds and headphones` / `Speakers`, missing `Smartwatches`, `Gaming consoles`, `Monitors`, `Computer accessories`).
2. **Homepage Completeness:** Missing rotating promotional hero slides, horizontal electronics category strip with dedicated category photos, "Sell Your Old Device" section, "Recently Listed Products" section, interactive 5-step verification explainer, technology guides/editorial cards, clearly labelled sample customer testimonials, expandable FAQ accordion, and enhanced footer.
3. **Required Routes Missing:**
   - `/categories` and `/categories/:slug`
   - `/about`, `/how-it-works`, `/trust`, `/faq`
   - `/profile` (User Profile, Location, Demo OTP, Demo KYC, Role selection)
   - `/wishlist` (dedicated route + Buyer Dashboard tab)
   - `/cart` (dedicated cart view + Checkout)
   - `/seller/listings` & `/seller/sales` (My Listings & Sales History + order dispatch controls)
4. **9-Step Seller Listing Wizard:** Current `ListingWizardPage.tsx` only has 3 steps and skips real file upload, AI QuickCheck submission, AI observation review, condition report preview, and blockchain hash registration.
5. **Product Details Enhancements:** Missing similar products section, battery health display, QR verification modal/panel, and real backend cart/wishlist integration.
6. **Admin & Dispute Enhancements:** Needs real evidence inspection, KYC approval, credential revocation on `IdentityRegistry`, AI review approval/rejection on `ProductRegistry`, and dispute resolution on `DisputeRegistry`.

---

## 4. Database, Blockchain & AI Integration Requirements

### Database (`backend/prisma/schema.prisma`)
- Extend `User` with `city`, `bio`, `handle`, `preferredMode`, `mobileVerified`, `emailVerified`, `kycStatus`, `credentialId`, `credentialStatus`, `credentialCommitment`, `credentialTxHash`.
- Extend `Listing` with `variant`, `batteryHealth`, `knownDefects`, `accessories`, `specs`, `sellerChecklist`, `flagged`, `flagReason`.
- Add models: `ConditionReport`, `Order`, `OrderMilestone`, `Address`, `WishlistItem`, `Dispute`, `BlockchainRecord`.
- Provide dual-mode persistence in `backend/src/config/database.js`: Prisma + PostgreSQL when `DATABASE_URL` is reachable, and automatic/explicit `LOCAL_DEMO_DB` (`backend/data/sellkaro-store.json`) fallback when PostgreSQL is unavailable locally, seeded with realistic demo accounts and electronics listings.

### Blockchain (`blockchain/` + `backend/`)
- Install `blockchain/` dependencies, compile Solidity `0.8.28`, run Hardhat test suite.
- Run local Hardhat node (`8545`), deploy contracts with `deploy-local.js`, and configure `backend/.env` with `IdentityRegistry`, `ProductRegistry`, `TransactionRegistry`, `DisputeRegistry` addresses and Hardhat signer keys (operator `#0`, reviewer `#1`) strictly via environment variables (no hardcoded production secrets).
- Public verification endpoint returns live on-chain verification (`hashMatches`, `status`, `contractAddress`, `txHash`, `network`, `chainId`, `anchoredAt`) alongside honest verification disclaimer.

### AI Service (`ai-service/` + `backend/`)
- Create `ai-service/.venv`, install `requirements.txt`, expand `ProductCategory` to all 10 electronics categories (while retaining `"Audio & Studio"` alias for backward compatibility), run `pytest`.
- Backend `/api/quickcheck/analyze` sends multipart-uploaded images (base64 encoded) and seller checklist/claims to FastAPI `POST /api/v1/quickcheck/analyze` with graceful offline fallback if AI service is down.

---

## 5. Development Priorities

1. **P0 — Infrastructure & Smart Contracts:** Install `blockchain` & `ai-service` dependencies, update AI category schema, compile & test Solidity contracts, verify AI `pytest` passes.
2. **P1 — Unified Backend & Persistence:** Expand Prisma schema, implement `LOCAL_DEMO_DB` fallback + Prisma support, wire `multer` uploads, complete REST APIs for Auth/OTP/KYC, Listings, QuickCheck, Reports (SHA-256), Blockchain (`ethers` v6), Orders/Delivery OTP, Wishlist/Cart/Addresses, Disputes, and Admin operations, plus seed demo data.
3. **P2 — Real Studio Electronics Imagery:** Generate crisp studio photographs for all 10 electronics categories into `frontend/public/images/`.
4. **P3 — Frontend Design Polish & Full Integration:** Install `framer-motion`, align API client & services with backend envelope & JWT auth, build the 9-step Seller Listing Wizard, rich Cashify-inspired warm-ivory/sage-emerald Homepage, all required public/buyer/seller/trust/admin pages, and ensure zero dead buttons/links.
5. **P4 — End-to-End QA & Documentation:** Run TypeScript/lint/build/tests across all 4 modules, run live local servers (Hardhat node, AI service, Express backend, Vite frontend), test full Seller → Listing → Evidence → AI QuickCheck → Condition Report → Blockchain Hash → Buyer Verification → Order → Delivery OTP → Dispute → Admin Resolution flow, and write `README.md`, `docs/IMPLEMENTATION_REPORT.md`, and `docs/RUN_GUIDE.md`.
