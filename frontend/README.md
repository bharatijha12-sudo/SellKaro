# SellKaro Frontend

React + TypeScript + Vite + Tailwind CSS frontend for **SellKaro** — an evidence-backed dual marketplace for second-hand electronics and online freelance services.

## Setup & Commands

```bash
cd frontend
npm install
npm run dev      # Start local Vite dev server
npm run lint     # TypeScript type-check (tsc --noEmit)
npm run build    # Production build (tsc -b && vite build)
npm test         # Vitest + React Testing Library suite
```

## Environment Variables

Copy `.env.example` to `.env` if connecting to a live backend API:

```env
VITE_API_BASE_URL=
```

When `VITE_API_BASE_URL` is unset, `src/services/*` uses isolated `DEMO` mock adapters and fixtures (`src/mocks/*`).

## Figma Reference

- **Design System & Foundations:** https://www.figma.com/design/KYN9d9ZSGqwefKOHY1yQhk

## Routes

- `/` — Dual Marketplace Home (Second-Hand Products + Online Services)
- `/search` — Search & Faceted Filters (`?kind=product|service`)
- `/products/:id` — Product Detail + Evidence Summary + Seller Credential
- `/services/:id` — Service Detail + Package Tiers + Freelancer Credential
- `/sellers/:id` — Seller & Freelancer Public Profile
- `/login`, `/register` — Demo OTP Auth & Role Onboarding
- `/buyer`, `/checkout`, `/orders/:id` — Buyer Dashboard, OpenStreetMap Address Pin Checkout (Demo), Order Tracking & Delivery OTP (Demo)
- `/seller`, `/seller/new` — Seller/Freelancer Hub & Dual Listing Wizard
- `/quickcheck/:id`, `/reports/:id`, `/verify/:id`, `/disputes` — AI QuickCheck Review, Condition Report, QR Hash Verifier & Disputes
- `/admin` — Human Reviewer & Governance Console
