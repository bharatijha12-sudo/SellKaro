# SellKaro — Windows Local Development Setup Report

**Date:** 2026-12-12  
**Workspace:** `c:\Users\bhara\Downloads\SellKaro-main\SellKaro-main`  
**Environment:** Windows PowerShell (`Node v24.11.1`, `npm 11.6.2`, `Python 3.11.9`, PostgreSQL not installed locally)

---

## 1. Files Created or Modified

| File | Action | Purpose |
|---|---|---|
| [backend/.env](file:///c:/Users/bhara/Downloads/SellKaro-main/SellKaro-main/backend/.env) | Updated | Replaced predictable dev `JWT_SECRET` string with a freshly generated 64-char CSPRNG hex secret (`crypto.randomBytes(32)`); preserved `USE_LOCAL_DEMO_DB=auto`, `PORT=5000`, `FRONTEND_URL=http://localhost:5173`, `AI_SERVICE_URL=http://localhost:8000`, Hardhat RPC & local test keys. |
| [blockchain/.env](file:///c:/Users/bhara/Downloads/SellKaro-main/SellKaro-main/blockchain/.env) | Created | Created from `blockchain/.env.example` for `.env` parity across all modules (testnet `DEPLOYER_PRIVATE_KEY` left empty). |
| [.gitignore](file:///c:/Users/bhara/Downloads/SellKaro-main/SellKaro-main/.gitignore) | Created | Root `.gitignore` ensuring `.env`, `.env.*`, `node_modules/`, `.venv/`, `backend/data/`, `backend/uploads/*`, and build artifacts are never committed. |
| [backend/src/config/cors.js](file:///c:/Users/bhara/Downloads/SellKaro-main/SellKaro-main/backend/src/config/cors.js) | Updated | Expanded CORS origin check from single exact string to support comma-separated `FRONTEND_URL` entries plus Windows loopback equivalents (`http://localhost` and `http://127.0.0.1` on `5173`, `5174`, `4173`) and non-browser requests without `Origin`. |
| [backend/src/services/blockchain.service.js](file:///c:/Users/bhara/Downloads/SellKaro-main/SellKaro-main/backend/src/services/blockchain.service.js) | Updated | Added `hasDeployedCode()` bytecode verification (`provider.getCode(address)`) before calling contracts or reporting ready on `/api/blockchain/status`, plus mtime-aware `loadManifest()` reload so contract deployments after backend startup take effect automatically. |
| [frontend/vite.config.ts](file:///c:/Users/bhara/Downloads/SellKaro-main/SellKaro-main/frontend/vite.config.ts) | Updated | Added explicit `server: { host: 'localhost', port: 5173 }` matching `FRONTEND_URL` and `VITE_API_BASE_URL`. |
| [docs/RUN_GUIDE.md](file:///c:/Users/bhara/Downloads/SellKaro-main/SellKaro-main/docs/RUN_GUIDE.md) | Updated | Updated with complete Windows PowerShell & VS Code instructions, database fallback guidance, testing steps, and common error troubleshooting. |

*(Existing valid configs preserved: [ai-service/.env](file:///c:/Users/bhara/Downloads/SellKaro-main/SellKaro-main/ai-service/.env) and [frontend/.env](file:///c:/Users/bhara/Downloads/SellKaro-main/SellKaro-main/frontend/.env).)*

---

## 2. Configuration Completed

- **Backend (`PORT=5000`, `API_PREFIX=/api`):**
  - `NODE_ENV=development`
  - `USE_LOCAL_DEMO_DB=auto` (falls back cleanly after an 800ms TCP check when PostgreSQL is absent locally and auto-seeds `backend/data/sellkaro-store.json`)
  - Cryptographically random `JWT_SECRET`, `JWT_EXPIRES_IN=7d`, `BCRYPT_SALT_ROUNDS=10`
  - `UPLOAD_DIR=uploads` (`backend/uploads/` verified writable & statically served at `/uploads`)
  - `AI_SERVICE_URL=http://localhost:8000`
  - `BLOCKCHAIN_RPC_URL=http://127.0.0.1:8545`, `BLOCKCHAIN_CHAIN_ID=31337`, `BLOCKCHAIN_MANIFEST_PATH=../blockchain/deployments/localhost.json`
- **Frontend (`http://localhost:5173`):**
  - `VITE_API_BASE_URL=http://localhost:5000`
  - Verified zero private keys, JWT secrets, or Gemini API keys exist in `frontend/src/`.
- **AI Service (`http://127.0.0.1:8000`):**
  - `APP_ENV=development`, `VISION_PROVIDER=offline_fallback`, `GEMINI_API_KEY=` (empty)
  - Verified OpenCV availability (`opencvAvailable: true`) and deterministic human-review fallback without any API key.
- **Dependencies & Directories Verified Installed:**
  - `blockchain/node_modules`, `backend/node_modules`, `frontend/node_modules`, `ai-service/.venv` (Python `3.11.9`), `backend/uploads/`, and `blockchain/deployments/localhost.json`.

---

## 3. Problems Fixed

1. **Predictable Dev JWT Secret Replaced:** Replaced `JWT_SECRET=sellkaro-local-dev-jwt-secret-2026-hackathon-key` in `backend/.env` with a cryptographically generated 64-char hex secret.
2. **Missing Root `.gitignore` & `blockchain/.env`:** Added root `.gitignore` and created `blockchain/.env` from `blockchain/.env.example`.
3. **Ephemeral Hardhat Node Desync Guard:** Because `npx hardhat node` starts empty while `blockchain/deployments/localhost.json` remains on disk between sessions, starting the backend before running `deploy-local.js` previously reported `connected: true` even though contract addresses held no bytecode (`0x`). Added `hasDeployedCode()` and manifest `mtimeMs` auto-reload in `backend/src/services/blockchain.service.js`, cleanly reporting `contractsDeployed: false` with actionable deployment instructions and falling back gracefully until contracts are deployed.
4. **Windows Loopback CORS Mismatch:** Updated `backend/src/config/cors.js` so both `http://localhost:5173` and `http://127.0.0.1:5173` (plus `5174` / `4173`) succeed on CORS preflight requests in local development.

---

## 4. Tests Actually Executed & Observed Results

| Suite / Verification | Command Run | Observed Result |
|---|---|---|
| **Backend Prisma + Unit/E2E Suite** | `npm run prisma:validate; npm test` (`backend/`) | **Schema valid; 22 passed, 0 failed** across 4 suites (`auth`, `endToEnd`, `health`, `listings`) using `LOCAL_DEMO_STORE` fallback. |
| **AI QuickCheck Pytest Suite** | `.\.venv\Scripts\python.exe -m pytest -v` (`ai-service/`) | **23 passed, 1 Starlette deprecation warning** in `8.50s` (OpenCV checks, Gemini mock transport, offline fallback). |
| **Blockchain Contract Suite** | `npx hardhat test` (`blockchain/`) | **30 passing** in `4s` (`IdentityRegistry`, `ProductRegistry`, `TransactionRegistry`, `DisputeRegistry`, `Lock`, E2E). |
| **Frontend Lint & Build** | `npm run lint; npm run build` (`frontend/`) | **Passed** (`tsc --noEmit` 0 errors; Vite built `2096` modules cleanly in `25.43s`). |
| **Frontend Vitest Suite** | `npx vitest run` (`frontend/`) | **9 passed** across `tests/app.test.tsx`. |
| **Live 4-Service Integration & Config Probe** | Started `hardhat node` (`8545`) + `uvicorn` (`8000`) + `node src/server.js` (`5000`) + `vite` (`5173`), deployed & seeded contracts, probed CORS/uploads/E2E | **Exited 0 — All checks passed:** undeployed Hardhat guard (`contractsDeployed: false`), post-deploy hot detection (`contractsDeployed: true`), CORS allow/block, `http://localhost:5173/` HTTP 200, multipart upload write/serve/cleanup in `backend/uploads/`, AI OpenCV `true`, `local-demo-store` seeding, `ProductRegistry` anchor + verification, `TransactionRegistry` Delivery OTP completion, and `DisputeRegistry` human resolution. |

---

## 5. Remaining Errors / Limitations

- **Zero blocking errors remain** for local Windows development.
- **PostgreSQL Not Installed Locally:** `psql` is absent on this machine (`USE_LOCAL_DEMO_DB=auto` uses `backend/data/sellkaro-store.json` automatically). Switching to real PostgreSQL later only requires installing/starting PostgreSQL, setting credentials in `backend/.env`, setting `USE_LOCAL_DEMO_DB=false`, and running `npx prisma db push`.
- **External Integrations Simulated:** Demo OTP (`4829`), demo KYC review, and sandbox checkout run locally without paid SMS, KYC, or payment APIs. AI image inspection runs OpenCV quality screening + offline fallback unless `VISION_PROVIDER=gemini` and `GEMINI_API_KEY` are configured.

---

## 6. Exact Commands to Launch SellKaro in VS Code

Open **4 PowerShell terminals** from `c:\Users\bhara\Downloads\SellKaro-main\SellKaro-main\`:

1. **Terminal 1 — Local Blockchain Node + Contract Deployment**
   ```powershell
   cd blockchain
   npx hardhat node
   ```
   *(Once listening on `127.0.0.1:8545`, run in another PowerShell tab before using on-chain features:)*
   ```powershell
   cd blockchain
   npm run deploy:local
   npm run seed:local
   ```

2. **Terminal 2 — AI QuickCheck Service (`http://127.0.0.1:8000`)**
   ```powershell
   cd ai-service
   .\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
   ```

3. **Terminal 3 — Express Backend API (`http://localhost:5000`)**
   ```powershell
   cd backend
   npm start
   ```

4. **Terminal 4 — React Frontend (`http://localhost:5173`)**
   ```powershell
   cd frontend
   npm run dev
   ```

Then open **http://localhost:5173** and sign in with any seeded demo account (password **`Password123!`**, demo OTP **`4829`**):
- Buyer: `buyer@sellkaro.demo`
- Seller: `seller@sellkaro.demo`
- Admin: `admin@sellkaro.demo`
