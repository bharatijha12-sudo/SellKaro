# SellKaro

> **Buy with confidence. Sell with evidence.**

SellKaro is a full-stack, blockchain-backed second-hand electronics marketplace covering 10 electronics categories (**Smartphones, Laptops, Tablets, Smartwatches, Earbuds and headphones, Cameras, Gaming consoles, Speakers, Monitors, Computer accessories**).

## Core Architecture

- **Frontend (`frontend/`):** React 18, TypeScript, Tailwind CSS, Framer Motion, Leaflet, `qrcode.react` — Cashify-inspired warm-ivory, charcoal, and muted-sage marketplace UI with a 9-step Seller Listing Wizard, Buyer Checkout & Delivery OTP, Condition Reports, Public QR Hash Verifier, and Admin Governance Console.
- **Backend (`backend/`):** Node.js, Express 5, Prisma (PostgreSQL + local JSON fallback store), JWT auth (`bcryptjs`), `multer` evidence uploads, OpenAI/FastAPI AI bridge, and `ethers` v6 smart contract relayer.
- **AI QuickCheck (`ai-service/`):** Python FastAPI + OpenCV media quality screening (blur, glare, exposure, duplicates) + interchangeable Vision AI / honest offline fallback + deterministic human-review escalation.
- **Blockchain (`blockchain/`):** Solidity `0.8.28` + Hardhat registries (`IdentityRegistry`, `ProductRegistry`, `TransactionRegistry`, `DisputeRegistry`) anchoring non-PII credential commitments, SHA-256 Condition Report hashes, order milestones, and human-reviewed dispute outcomes.

## Documentation

- [Project Audit](docs/PROJECT_AUDIT.md)
- [Implementation Report](docs/IMPLEMENTATION_REPORT.md)
- [Run & Deployment Guide](docs/RUN_GUIDE.md)
