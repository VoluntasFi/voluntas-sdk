import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  ELYSIUM_CHAIN_ID,
  VoluntasReadOnlyClient,
  buildGovernanceBallotMessage,
  buildRfqDealUrl,
  calculateSettlementBreakdown,
  compareOtcVsAmmSlippage,
  evaluateVlntStanding,
  fetchElysiumWalletStandingRpc,
  formatTokenUnitsExact,
  minGrossForSellerNet,
  parseGovernanceBallotMessage,
  parseRfqDealUrl,
  parseTokenUnits,
  validateAgreementConstraints,
} from "../dist/index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

test("parseTokenUnits and formatTokenUnitsExact preserve exact BigInt precision", () => {
  const usdcRaw = parseTokenUnits("1,250.50", 6);
  assert.equal(usdcRaw, 1_250_500_000n);
  assert.equal(formatTokenUnitsExact(usdcRaw, 6), "1250.5");

  const hypeRaw = parseTokenUnits("42.125", 18);
  assert.equal(hypeRaw, 42_125_000_000_000_000_000n);
  assert.equal(formatTokenUnitsExact(hypeRaw, 18), "42.125");
});

test("calculateSettlementBreakdown enforces floor fee and seller dust retention", () => {
  const res = calculateSettlementBreakdown(1_000_000_000n, 20);
  assert.equal(res.protocolFee, 2_000_000n);
  assert.equal(res.sellerNet, 998_000_000n);

  const odd = calculateSettlementBreakdown(101n, 20);
  assert.equal(odd.protocolFee, 0n);
  assert.equal(odd.sellerNet, 101n);

  assert.throws(() => calculateSettlementBreakdown(1_000n, 51), /out of allowed/);
});

test("minGrossForSellerNet finds minimal integer gross satisfying net floor", () => {
  const minSellerNet = 1_000_000_000n;
  const g20 = minGrossForSellerNet(minSellerNet, 20);
  const b20 = calculateSettlementBreakdown(g20, 20);
  assert.ok(b20.sellerNet >= minSellerNet);
  const oneLess = calculateSettlementBreakdown(g20 - 1n, 20);
  assert.ok(oneLess.sellerNet < minSellerNet);

  const g10 = minGrossForSellerNet(minSellerNet, 10);
  assert.ok(g10 < g20);
  assert.ok(calculateSettlementBreakdown(g10, 10).sellerNet >= minSellerNet);
});

test("validateAgreementConstraints rejects buyer cap breaches and seller net shortfalls", () => {
  const failSeller = validateAgreementConstraints({
    quoteGross: 1_000_000_000n,
    feeBps: 20,
    sellerMinNet: 1_000_000_000n,
    buyerMaxGross: 1_050_000_000n,
  });
  assert.equal(failSeller.valid, false);
  assert.equal(failSeller.reason, "BELOW_SELLER_NET_MINIMUM");

  const pass = validateAgreementConstraints({
    quoteGross: failSeller.minRequiredGross,
    feeBps: 20,
    sellerMinNet: 1_000_000_000n,
    buyerMaxGross: 1_050_000_000n,
  });
  assert.equal(pass.valid, true);
});

test("compareOtcVsAmmSlippage demonstrates OTC net savings on thin launchpad pools", () => {
  const res = compareOtcVsAmmSlippage({
    side: "SELL",
    quantity: 500_000,
    basePriceUsd: 0.025,
    quotePriceUsd: 1,
    poolLiquidityUsd: 150_000,
    otcFeeBps: 10,
  });
  assert.equal(res.spotValueUsd, 12_500);
  assert.ok(res.ammPriceImpactPct > 10);
  assert.ok(res.netSavedUsd > 1_500);
});

test("evaluateVlntStanding and governance ballot round-trip match Elysium 99901", () => {
  const std = evaluateVlntStanding(500n * 10n ** 18n);
  assert.equal(std.tier, "standard");
  assert.equal(std.feeBps, 20);
  assert.equal(std.agentSlotLimit, 3);
  assert.equal(std.governanceEligible, false);

  const voter = evaluateVlntStanding(1_500n * 10n ** 18n);
  assert.equal(voter.tier, "standard");
  assert.equal(voter.governanceEligible, true);

  const holder = evaluateVlntStanding(25_000n * 10n ** 18n);
  assert.equal(holder.tier, "holder");
  assert.equal(holder.feeBps, 10);
  assert.equal(holder.agentSlotLimit, 10);
  assert.equal(holder.governanceEligible, true);

  const msg = buildGovernanceBallotMessage({
    proposalId: "VIP-01",
    optionId: "ytr",
    voterAddress: "0x1111111111111111111111111111111111111111",
    timestampIso: "2026-12-02T12:00:00.000Z",
  });
  const parsed = parseGovernanceBallotMessage(msg);
  assert.ok(parsed);
  assert.equal(parsed.chainId, ELYSIUM_CHAIN_ID);
  assert.equal(parsed.proposalId, "VIP-01");
  assert.equal(parsed.optionId, "ytr");
});

test("buildRfqDealUrl and parseRfqDealUrl round-trip deal parameters", () => {
  const url = buildRfqDealUrl({
    side: "SELL",
    baseSymbol: "MONTRA",
    quoteSymbol: "USDC",
    quantity: "250000",
    makerWallet: "0x2222222222222222222222222222222222222222",
    isPrivate: true,
  });
  assert.ok(url.startsWith("https://voluntas.trade/rfq?"));
  const parsed = parseRfqDealUrl(url);
  assert.equal(parsed.side, "SELL");
  assert.equal(parsed.baseSymbol, "MONTRA");
  assert.equal(parsed.quoteSymbol, "USDC");
  assert.equal(parsed.quantity, "250000");
  assert.equal(parsed.isPrivate, true);
});

test("VoluntasReadOnlyClient and fetchElysiumWalletStandingRpc handle JSON payloads cleanly", async () => {
  const mockFetch = async (input, init) => {
    const u = String(input);
    if (u.includes("/api/spot")) {
      return new Response(
        JSON.stringify({
          pricesUsd: { HYPE: 65.5, USDC: 1 },
          hypeSpotUsd: 65.5,
          source: "hyperliquid",
          updatedAt: "2026-12-02T12:00:00.000Z",
        }),
        { status: 200 }
      );
    }
    if (u.includes("rpc.elysium")) {
      const body = JSON.parse(String(init?.body || "{}"));
      if (body.method === "eth_blockNumber") {
        return new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result: "0x186a0" }));
      }
      if (body.method === "eth_getBalance") {
        return new Response(
          JSON.stringify({ jsonrpc: "2.0", id: 1, result: "0x8ac7230489e80000" })
        );
      }
      return new Response(
        JSON.stringify({ jsonrpc: "2.0", id: 1, result: "0x00000000000000000000000000000000000000000000054b40b1f852bda00000" })
      );
    }
    return new Response(JSON.stringify({ error: "NOT_FOUND" }), { status: 404 });
  };

  const client = new VoluntasReadOnlyClient({ fetchImpl: mockFetch });
  const spot = await client.getSpotPrices();
  assert.equal(spot.hypeSpotUsd, 65.5);

  const standing = await fetchElysiumWalletStandingRpc(
    "0x3333333333333333333333333333333333333333",
    {
      vlntContractAddress: "0x4444444444444444444444444444444444444444",
      fetchImpl: mockFetch,
    }
  );
  assert.equal(standing.chainId, 99901);
  assert.equal(standing.blockNumber, 100000);
  assert.equal(standing.balances.hypeHuman, "10");
  assert.equal(standing.tier, "holder");
  assert.equal(standing.feeBps, 10);
});

test("bundled OpenAPI 3.1 specification is valid JSON with Elysium 99901 paths", () => {
  const oaPath = path.join(__dirname, "..", "openapi", "openapi.v3.1.json");
  const spec = JSON.parse(fs.readFileSync(oaPath, "utf8"));
  assert.equal(spec.openapi, "3.1.0");
  assert.ok(spec.paths["/api/spot"]);
  assert.ok(spec.paths["/api/quote/simulate"]);
  assert.ok(spec.paths["/api/token/standing"]);
  assert.ok(spec.paths["/api/network"]);
  assert.ok(spec.paths["/api/governance"]);
});
