# SellKaro Frontend Progress

## Status
Complete initial frontend implementation across all 9 execution phases inside `/frontend` only.

## Figma Reference
- **File:** `SellKaro – Frontend Design System & Screens` (`https://www.figma.com/design/KYN9d9ZSGqwefKOHY1yQhk`)
- **Preserved:** 3 Starter pages, variable collections (`Primitives`, `Color`, `Spacing`, `Radius`), text styles, effect styles, studio image assets, and `00 Foundations` section.

## Completed Modules
- **Design Tokens & UI Primitives:** `src/styles/tokens.css`, `src/styles/index.css`, `src/styles/animations.css`, `Button`, `Badge`, `Input`/`Select`/`TextArea`, `Modal`, `Toast`, `Skeleton`, `ProductCard`, `ServiceCard`, `EmptyState`, `ErrorState`, `LoadingState`.
- **Navigation & Layouts:** `Header` (dual Products/Services mode switch, search, wishlist/bag counters, demo role switcher), `Footer`, `AccountNav`, `PublicLayout`, `BuyerLayout`, `SellerLayout`, `AdminLayout`.
- **Public Marketplace & Details:** `HomePage`, `SearchPage`, `ProductDetailPage`, `ServiceDetailPage`, `SellerProfilePage`, `NotFoundPage`.
- **Auth & Buyer Experience:** `LoginPage`, `RegisterPage`, `BuyerDashboardPage`, `CheckoutPage` + `AddressMapPicker` (Leaflet/OpenStreetMap), `OrderTrackingPage` (milestones + demo delivery OTP), `DisputePage`.
- **Seller & Freelancer Experience:** `SellerDashboardPage`, `ListingWizardPage` (branching Second-Hand Products & Online Services + file upload validation + seller-tested checklist).
- **Trust, Verification & Admin:** `QuickCheckPage`, `ConditionReportPage` (4 separated evidence layers + unverified boundaries), `VerificationPage` (`qrcode.react` QR + Active/Human Review/Revoked/Hash Mismatch states), `AdminDashboardPage` (human review queue, KYC review, dispute arbitration, credential revocation).

## Mock-vs-Live Boundaries
- When `VITE_API_BASE_URL` is unset, `src/services/*` returns isolated `DEMO` fixtures (`src/mocks/*`).
- OTP, KYC, checkout payment, and Polygon testnet registry hashes are explicitly labeled as `DEMO / SANDBOX` simulations.
- Backend API contracts needed before switching live: `/api/listings`, `/api/products/:id`, `/api/services/:id`, `/api/auth/*`, `/api/reports/:id`, `/api/verify/:id`, `/api/orders/*`, `/api/disputes/*`, `/api/admin/*`.

## Verification Commands
- `npm run lint` (`tsc --noEmit`)
- `npm run build` (`tsc -b && vite build`)
- `npm test` (`vitest run`)
