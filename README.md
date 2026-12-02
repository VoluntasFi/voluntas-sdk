# `@voluntasfi/sdk`

Zero-dependency TypeScript SDK, exact `BigInt` escrow fee and seller net-floor engine, constant-product AMM vs OTC slippage comparator, live Elysium RPC `$VLNT` wallet standing inspector, RFQ deal ticket serializer, and OpenAPI 3.1 schema for **Voluntas** ([https://voluntas.trade](https://voluntas.trade)) on **Elysium Mainnet** (`Chain ID 99901`).

## Capabilities

- **Read-Only Elysium OTC Client (`VoluntasReadOnlyClient`)**: Query live Hyperliquid `HYPE` and Elysium DEX prices (`/api/spot`), simulate zero-slippage OTC block execution (`/api/quote/simulate`), inspect on-chain wallet standing (`/api/token/standing`), list sanitized public OTC mandates (`/api/network`), and fetch `$VLNT` governance proposals (`/api/governance`).
- **Exact `BigInt` Settlement Math (`calculateSettlementBreakdown`, `minGrossForSellerNet`, `validateAgreementConstraints`)**: Mirrors `VoluntasEscrow.sol` integer floor division bit-for-bit (`protocolFee = floor(grossQuote * feeBps / 10000)`) with zero IEEE-754 floating-point drift.
- **AMM vs Zero-Slippage OTC Comparator (`compareOtcVsAmmSlippage`)**: Evaluates constant-product price impact and LP fee drag against Voluntas OTC settlement across thin Elysium launchpad and ecosystem pools.
- **Direct Elysium RPC `$VLNT` Standing (`fetchElysiumWalletStandingRpc`)**: Queries `https://rpc.elysium.kinetiq.xyz` (`Chain ID 99901`) directly for live block height, Native `HYPE`, Bridged `USDC`, and `$VLNT` balances to compute protocol fee tiers (`20 bps` vs `10 bps`) and governance eligibility.
- **Canonical RFQ Deal Links (`buildRfqDealUrl`, `parseRfqDealUrl`)**: Deterministic serialization for shareable `/rfq` block trade tickets.

## Installation

Install directly from GitHub (zero runtime dependencies, compiled `dist/` included):

```bash
npm install github:VoluntasFi/voluntas-sdk
```

## Quick Start

```ts
import {
  VoluntasReadOnlyClient,
  calculateSettlementBreakdown,
  compareOtcVsAmmSlippage,
  minGrossForSellerNet,
} from "@voluntasfi/sdk";

const client = new VoluntasReadOnlyClient({
  baseUrl: "https://voluntas.trade",
});

// 1. Fetch live Elysium Mainnet spot prices & pool liquidity
const spot = await client.getSpotPrices();
console.log("Live HYPE USD:", spot.hypeSpotUsd, "Source:", spot.source);

// 2. Simulate a 250,000 MONTRA -> USDC OTC block vs Elysium AMM pool impact
const quote = await client.simulateOtcQuote({
  side: "SELL",
  baseSymbol: "MONTRA",
  quoteSymbol: "USDC",
  quantity: "250000",
  holderTier: true,
});
console.log("OTC Net USDC:", quote.sellerNetHuman, "Saved USD:", quote.ammComparison.netSavedUsd);

// 3. Exact BigInt seller net-floor calculation (6-decimal USDC, 10 bps holder fee)
const minGross = minGrossForSellerNet(10_000_000_000n, 10);
const breakdown = calculateSettlementBreakdown(minGross, 10);
console.log(breakdown.grossQuote, breakdown.protocolFee, breakdown.sellerNet);
```

## $VLNT Protocol Tiers on Elysium Mainnet (`Chain ID 99901`)

| Tier | Holding | Settlement Fee | Agent Slots | Governance (`/vote`) |
| :- | :- | :- | :- | :- |
| **Standard** (`standard`) | `0 $VLNT` | `0.20%` (`20 bps`) | `3` | View & verify |
| **Governance Voter** | `1,000 $VLNT` | `0.20%` (`20 bps`) | `3` | `1 $VLNT = 1 Vote` (EIP-191) |
| **Verified Holder** (`holder`) | `10,000 $VLNT` | `0.10%` (`10 bps`) | `10` | `1 $VLNT = 1 Vote` (EIP-191) |

- Immutable `VoluntasEscrow` fee ceiling: `MAX_FEE_BPS = 50` (`0.50%`).

## Live Endpoints

- Production Terminal: `https://voluntas.trade`
- OpenAPI 3.1 Specification: `https://voluntas.trade/openapi.json`
- Release Changelog & Atom Feed: `https://voluntas.trade/changelog` · `https://voluntas.trade/feed.xml`
- Technical Documentation: `https://voluntas.trade/docs`
- Elysium Block Explorer: `https://elysium.kinetiq.xyz`

## License

MIT
