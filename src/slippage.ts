import type { OtcSide } from "./types.js";

export const DEFAULT_AMM_SWAP_FEE_BPS = 30;
export const DEFAULT_LIMIT_BUFFER_BPS = 150;

export interface SlippageComparisonInput {
  side: OtcSide;
  quantity: number;
  basePriceUsd: number;
  quotePriceUsd: number;
  poolLiquidityUsd: number;
  otcFeeBps?: number;
  ammSwapFeeBps?: number;
}

export interface SlippageComparisonOutput {
  spotValueUsd: number;
  spotQuoteUnits: number;
  poolLiquidityUsd: number;
  ammPriceImpactPct: number;
  ammTotalLossPct: number;
  ammEffectiveQuoteUnits: number;
  otcEffectiveQuoteUnits: number;
  netSavedQuoteUnits: number;
  netSavedUsd: number;
  exceedsPoolDepth: boolean;
}

/**
 * Compares constant-product AMM execution against zero-slippage Voluntas OTC settlement
 * for any block size on Elysium Mainnet (Chain ID 99901).
 */
export function compareOtcVsAmmSlippage(
  input: SlippageComparisonInput
): SlippageComparisonOutput {
  if (!Number.isFinite(input.quantity) || input.quantity <= 0) {
    throw new Error("Quantity must be strictly positive");
  }
  if (
    !Number.isFinite(input.basePriceUsd) ||
    input.basePriceUsd <= 0 ||
    !Number.isFinite(input.quotePriceUsd) ||
    input.quotePriceUsd <= 0
  ) {
    throw new Error("Token USD prices must be strictly positive");
  }

  const spotValueUsd = input.quantity * input.basePriceUsd;
  const spotQuoteUnits = spotValueUsd / input.quotePriceUsd;
  const poolTvlUsd = Math.max(500, input.poolLiquidityUsd || 50_000);
  const singleSideReserveUsd = Math.max(250, poolTvlUsd / 2);

  const fAmm = (input.ammSwapFeeBps ?? DEFAULT_AMM_SWAP_FEE_BPS) / 10_000;
  const fOtc = Math.max(0, Math.min(50, input.otcFeeBps ?? 20)) / 10_000;

  if (input.side === "SELL") {
    const vAfterFee = spotValueUsd * (1 - fAmm);
    const ammOutUsd =
      (singleSideReserveUsd * vAfterFee) / (singleSideReserveUsd + vAfterFee);
    const pureCurveOutUsd =
      (singleSideReserveUsd * spotValueUsd) / (singleSideReserveUsd + spotValueUsd);

    const ammPriceImpactPct = Math.max(0, (1 - pureCurveOutUsd / spotValueUsd) * 100);
    const ammTotalLossPct = Math.max(0, (1 - ammOutUsd / spotValueUsd) * 100);

    const otcNetUsd = spotValueUsd * (1 - fOtc);
    const ammEffectiveQuoteUnits = ammOutUsd / input.quotePriceUsd;
    const otcEffectiveQuoteUnits = otcNetUsd / input.quotePriceUsd;
    const netSavedUsd = Math.max(0, otcNetUsd - ammOutUsd);

    return {
      spotValueUsd,
      spotQuoteUnits,
      poolLiquidityUsd: poolTvlUsd,
      ammPriceImpactPct,
      ammTotalLossPct,
      ammEffectiveQuoteUnits,
      otcEffectiveQuoteUnits,
      netSavedQuoteUnits: Math.max(0, otcEffectiveQuoteUnits - ammEffectiveQuoteUnits),
      netSavedUsd,
      exceedsPoolDepth: spotValueUsd >= singleSideReserveUsd * 0.88,
    };
  }

  const exceedsPoolDepth = spotValueUsd >= singleSideReserveUsd * 0.88;
  const cappedBuyUsd = Math.min(spotValueUsd, singleSideReserveUsd * 0.88);
  const scaleFactor = spotValueUsd / cappedBuyUsd;

  const pureCurveInUsd =
    ((singleSideReserveUsd * cappedBuyUsd) / (singleSideReserveUsd - cappedBuyUsd)) *
    scaleFactor;
  const ammInUsd = pureCurveInUsd / (1 - fAmm);

  const ammPriceImpactPct = Math.min(
    99.9,
    Math.max(0, (pureCurveInUsd / spotValueUsd - 1) * 100)
  );
  const ammTotalLossPct = Math.min(
    99.9,
    Math.max(0, (ammInUsd / spotValueUsd - 1) * 100)
  );

  const ammEffectiveQuoteUnits = ammInUsd / input.quotePriceUsd;
  const otcEffectiveQuoteUnits = spotQuoteUnits;
  const netSavedUsd = Math.max(0, ammInUsd - spotValueUsd);

  return {
    spotValueUsd,
    spotQuoteUnits,
    poolLiquidityUsd: poolTvlUsd,
    ammPriceImpactPct,
    ammTotalLossPct,
    ammEffectiveQuoteUnits,
    otcEffectiveQuoteUnits,
    netSavedQuoteUnits: Math.max(0, ammEffectiveQuoteUnits - otcEffectiveQuoteUnits),
    netSavedUsd,
    exceedsPoolDepth,
  };
}
