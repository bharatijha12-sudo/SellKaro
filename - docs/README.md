# SellKaro – Project Documentation

Welcome to the official technical documentation of SellKaro.

SellKaro is a trust-focused second-hand electronics marketplace that uses AI-assisted evidence analysis and blockchain-based records to improve transparency between buyers and sellers.

## Documentation Structure

| Folder | Purpose |
|---|---|
| architecture/ | System architecture, workflows and technology decisions |
| api/ | Backend API contracts and integration documentation |
| blockchain/ | Smart contract specifications and deployment details |
| ai/ | AI service specifications, evidence analysis and limitations |
| meeting-notes/ | Team discussions, decisions and progress |

## Project Modules

1. **Frontend:** React, TypeScript, Vite and Tailwind CSS.
2. **Backend:** Node.js, Express and PostgreSQL.
3. **Blockchain:** Solidity, Hardhat, ethers.js and Polygon testnet.
4. **AI & Evidence:** Python, FastAPI, OCR and image analysis.

## Core Workflow

Seller onboarding → Product listing → Evidence submission → AI-assisted QuickCheck → Report generation → Buyer verification → Order → Delivery confirmation or dispute.

## Important Principles

- Never claim that AI guarantees a defect-free product.
- Keep personal information and raw evidence off-chain.
- Use blockchain to verify the integrity of registered records.
- Clearly identify simulated OTP, KYC and payment features as demos.
- Send uncertain AI findings for human review.

## Team Coordination

Each developer must work within their assigned module.

Changes to shared API contracts, data formats and integration interfaces must be discussed and approved by the relevant team members before implementation.

---

**Project:** SellKaro  
**Documentation Status:** Initial setup
