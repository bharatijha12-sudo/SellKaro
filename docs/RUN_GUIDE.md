# SellKaro — Windows & VS Code Local Run Guide

## 1. Prerequisites

- **OS:** Windows 10 / 11 with PowerShell 5.1+ (or VS Code Integrated Terminal)
- **Node.js & npm:** Node v20+ (verified on `Node v24.11.1`, `npm 11.6.2`)
- **Python:** Python 3.11+ (verified on `Python 3.11.9`)
- **PostgreSQL (Optional):** PostgreSQL 15+ if you want persistent SQL storage. When PostgreSQL is not installed or stopped, the backend automatically switches to `LOCAL_DEMO_STORE` (`backend/data/sellkaro-store.json`) whenever `USE_LOCAL_DEMO_DB=auto`.

---

## 2. Initial Setup & Environment Configuration

All four modules have matching `.env.example` templates and local `.env` files (`.env` files are gitignored via root `.gitignore` and per-module `.gitignore` files):

### `backend/.env` (from `backend/.env.example`)
```ini
NODE_ENV=development
PORT=5000
API_PREFIX=/api
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/sellkaro?schema=public"
USE_LOCAL_DEMO_DB=auto
FRONTEND_URL=http://localhost:5173
JWT_SECRET=<cryptographically-random-64-hex-string>
JWT_EXPIRES_IN=7d
BCRYPT_SALT_ROUNDS=10
UPLOAD_DIR=uploads
MAX_FILE_SIZE_MB=10
AI_SERVICE_URL=http://localhost:8000
BLOCKCHAIN_RPC_URL=http://127.0.0.1:8545
BLOCKCHAIN_CHAIN_ID=31337
BLOCKCHAIN_NETWORK_NAME=Hardhat Localhost
BLOCKCHAIN_MANIFEST_PATH=../blockchain/deployments/localhost.json
BLOCKCHAIN_OPERATOR_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
BLOCKCHAIN_REVIEWER_KEY=0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d
```
- The Hardhat private keys above are **publicly known Hardhat default test account keys (#0 and #1)** for `localhost` only. Never reuse them on public networks.
- To regenerate `JWT_SECRET` in PowerShell at any time:
  ```powershell
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  ```

### `ai-service/.env` (from `ai-service/.env.example`)
```ini
APP_ENV=development
LOG_LEVEL=INFO
VISION_PROVIDER=offline_fallback
GEMINI_API_KEY=
```
- With `VISION_PROVIDER=offline_fallback` and an empty `GEMINI_API_KEY`, the AI service uses OpenCV media screening + deterministic fallback without needing any cloud API key.

### `frontend/.env` (from `frontend/.env.example`)
```ini
VITE_API_BASE_URL=http://localhost:5000
```

### `blockchain/.env` (from `blockchain/.env.example`)
Only needed if deploying to Polygon Amoy testnet in the future; leave `DEPLOYER_PRIVATE_KEY=` empty for local Hardhat development.

---

## 3. Dependency Installation (Fresh Machine / Reinstall)

Run from `SellKaro-main\SellKaro-main\` in Windows PowerShell:

```powershell
# 1. Blockchain
Set-Location .\blockchain
npm install

# 2. Backend + Prisma Client
Set-Location ..\backend
npm install
npm run prisma:generate

# 3. AI Service Python venv
Set-Location ..\ai-service
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt

# 4. Frontend
Set-Location ..\frontend
npm install
Set-Location ..
```

> **Note:** Calling `.\.venv\Scripts\python.exe` directly avoids Windows PowerShell script execution policy errors (`PSSecurityException`) that can block `.venv\Scripts\Activate.ps1`.

---

## 4. Database Setup

### Option A — Zero-Setup Local Demo Store (Default when PostgreSQL is Absent)
Keep `USE_LOCAL_DEMO_DB=auto` (or `true`) in `backend/.env`.  
When the backend starts and PostgreSQL is not reachable on TCP port `5432`, it automatically switches to `local-demo-store`, creates `backend/data/sellkaro-store.json`, and seeds demo accounts, 11 electronics listings across all 10 categories, condition reports, addresses, orders, disputes, and flags.

### Option B — Real PostgreSQL
1. Start PostgreSQL and create a database named `sellkaro`.
2. Update `DATABASE_URL` in `backend/.env` with your PostgreSQL username/password and set `USE_LOCAL_DEMO_DB=false`.
3. Push the Prisma schema from `backend/`:
   ```powershell
   Set-Location .\backend
   npx prisma db push
   ```

---

## 5. Launching All Services in VS Code (Separate PowerShell Terminals)

Open 4 split terminals inside VS Code rooted at `SellKaro-main\SellKaro-main\`:

### Terminal 1 — Local Hardhat Blockchain (`http://127.0.0.1:8545`)
```powershell
cd blockchain
npx hardhat node
```
Wait until `Started HTTP and WebSocket JSON-RPC server at http://127.0.0.1:8545/` appears.

### One-Time Contract Deployment Shell (Run After Terminal 1 Starts)
`npx hardhat node` runs an ephemeral in-memory chain. Every time you restart Terminal 1, run these two commands in a quick shell (or before starting requests):
```powershell
cd blockchain
npm run deploy:local
npm run seed:local
```

### Terminal 2 — AI QuickCheck Service (`http://127.0.0.1:8000`)
```powershell
cd ai-service
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

### Terminal 3 — Express Backend API (`http://localhost:5000`)
```powershell
cd backend
npm start
```
*(Or `npm run dev` for `nodemon` auto-restart on code edits.)*

### Terminal 4 — React Vite Frontend (`http://localhost:5173`)
```powershell
cd frontend
npm run dev
```

Open **http://localhost:5173** (or **http://127.0.0.1:5173**) in your browser.

---

## 6. Demo Account Credentials

All seeded demo accounts use password **`Password123!`** and demo OTP **`4829`**:

| Role | Name | Email | Credential / KYC Status |
|---|---|---|---|
| Buyer | Aarav Mehta | `buyer@sellkaro.demo` | `SK-ID-1048` (Active) |
| Seller | Riya Kapoor | `seller@sellkaro.demo` | `SK-ID-2204` (Active) |
| Seller (Pending KYC) | Kabir Nair | `kabir@sellkaro.demo` | `SK-ID-2891` (Pending) |
| Admin Reviewer | Ananya Rao | `admin@sellkaro.demo` | `SK-REV-0014` (Active) |

---

## 7. Testing Instructions

Run each module's verification suite in PowerShell from `SellKaro-main\SellKaro-main\`:

```powershell
# 1. Blockchain Smart Contracts
cd blockchain
npx hardhat test

# 2. AI QuickCheck Service
cd ..\ai-service
.\.venv\Scripts\python.exe -m pytest -v

# 3. Backend Prisma Validation & API/E2E Tests
cd ..\backend
npm run prisma:validate
npm test

# 4. Frontend TypeScript Lint, Build & Unit Tests
cd ..\frontend
npm run lint
npm run build
npm test
```

Quick health check URLs once running:
- Frontend UI: `http://localhost:5173`
- Backend health: `http://localhost:5000/api/health`
- Blockchain status: `http://localhost:5000/api/blockchain/status`
- AI QuickCheck health: `http://127.0.0.1:8000/health`

---

## 8. Common Errors & Solutions (Windows / VS Code)

| Symptom | Cause | Solution |
|---|---|---|
| `running scripts is disabled on this system` when activating `.venv` | PowerShell ExecutionPolicy restricts `Activate.ps1` | Skip activation and run `.\.venv\Scripts\python.exe -m ...` directly (as shown above). |
| `contractsDeployed: false` on `/api/blockchain/status` | Terminal 1 (`hardhat node`) restarted cleanly without re-deploying contracts | Run `cd blockchain; npm run deploy:local; npm run seed:local`. The backend automatically detects deployment without needing a restart. |
| `EADDRINUSE: address already in use :::5000` (or `5173`, `8000`, `8545`) | An older node/python terminal is still running | Close the old VS Code terminal or stop the PID via `Get-NetTCPConnection -LocalPort 5000` then `Stop-Process -Id <PID> -Force`. |
| `CORS` blocked error in browser when opening `127.0.0.1:5173` | Strictly matching only `localhost` | Already fixed in `backend/src/config/cors.js`, which allows both `localhost` and `127.0.0.1` on ports `5173`, `5174`, and `4173`. |
| Resetting demo data back to fresh seeded state | Previous demo listings/orders stored in local fallback JSON | Stop the backend, delete `backend/data/sellkaro-store.json`, and start `backend` again. |
| `VISION_PROVIDER=gemini` errors without API key | Gemini selected with empty `GEMINI_API_KEY` | Keep `VISION_PROVIDER=offline_fallback` in `ai-service/.env` for local offline OpenCV testing. |
