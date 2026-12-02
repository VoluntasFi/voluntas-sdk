import type { OtcSide } from "./types.js";
export declare const DEFAULT_AMM_SWAP_FEE_BPS = 30;
export declare const DEFAULT_LIMIT_BUFFER_BPS = 150;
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
export declare function compareOtcVsAmmSlippage(input: SlippageComparisonInput): SlippageComparisonOutput;
