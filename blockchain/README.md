# SellKaro Blockchain Module

Smart contracts, tests, deployment scripts, and ABI/address manifests for the SellKaro marketplace.

## Architecture

All four registries inherit `SellKaroAccess` (`owner`, `operator` backend relayer role, `reviewer` human governance role, and `paused` circuit breaker):

- `IdentityRegistry.sol`: Non-PII credential commitments (`Unverified`, `Pending`, `Active`, `Revoked`) and expiry checks.
- `ProductRegistry.sol`: Condition report SHA-256 hash anchoring, `Active`/`HumanReview`/`Superseded`/`Revoked` lifecycle, report versioning (`supersedeReport`), and mandatory check that `sellerCredentialId` is active in `IdentityRegistry`.
- `TransactionRegistry.sol`: Tamper-evident order and service milestone state transitions (`ORDER_CREATED`, `SELLER_CONFIRMED`, `DISPATCHED`, `DELIVERY_OTP_CONFIRMED`, `MILESTONE_LOCKED`, `DELIVERABLE_SUBMITTED`, `MILESTONE_RELEASED`, `ORDER_DISPUTED`).
- `DisputeRegistry.sol`: Dispute evidence commitments, atomic `Disputed` transition on linked `TransactionRegistry` orders, and human-reviewed dispute resolution (`ResolvedRefundRecommended`, `ResolvedListingUpheld`).

## Local Development & Testing

```shell
npx hardhat compile
npx hardhat test
```

## Local Deployment & ABI Export

To deploy to an ephemeral Hardhat network and generate `deployments/hardhat.json` + `deployments/abi/*.json`:

```shell
npm run deploy:hardhat
```

To run against a persistent local Hardhat node:

```shell
# Terminal 1
npm run node

# Terminal 2
npm run deploy:local
npm run seed:local
```

Or via Hardhat Ignition:

```shell
npm run ignition:local
```

## Backend Integration

After deploying, the backend can read contract addresses and ABIs from:
- `blockchain/deployments/<network>.json` (e.g. `deployments/localhost.json` or `deployments/hardhat.json`)
- `blockchain/deployments/abi/<ContractName>.json`
