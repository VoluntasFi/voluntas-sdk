export declare const BPS_DENOMINATOR = 10000n;
export declare const HARD_MAX_FEE_BPS = 50;
export declare const DEFAULT_BASE_FEE_BPS = 20;
export declare const DEFAULT_HOLDER_FEE_BPS = 10;
export declare function parseTokenUnits(humanValue: string, decimals: number): bigint;
export declare function formatTokenUnitsExact(rawValue: bigint | string, decimals: number): string;
export interface SettlementFeeBreakdown {
    grossQuote: bigint;
    feeBps: number;
    protocolFee: bigint;
    sellerNet: bigint;
}
/**
 * Computes exact integer protocol settlement fee and seller net proceeds
 * matching VoluntasEscrow.sol floor division:
 *   protocolFee = (grossQuote * BigInt(feeBps)) / 10_000n
 *   sellerNet   = grossQuote - protocolFee
 */
export declare function calculateSettlementBreakdown(grossQuote: bigint | string, feeBps: number): SettlementFeeBreakdown;
/**
 * Computes the exact smallest integer gross quote G such that:
 *   G - floor((G * feeBps) / 10_000) >= minSellerNet
 */
export declare function minGrossForSellerNet(minSellerNet: bigint | string, feeBps: number): bigint;
export interface ConstraintValidationResult {
    valid: boolean;
    reason?: string;
    breakdown?: SettlementFeeBreakdown;
    minRequiredGross?: bigint;
}
export declare function validateAgreementConstraints(params: {
    quoteGross: bigint | string;
    feeBps: number;
    sellerMinNet: bigint | string;
    buyerMaxGross: bigint | string;
}): ConstraintValidationResult;
