import { type VlntStandingTier, type WalletStandingResponse } from "./types.js";
export declare const HOLDER_THRESHOLD_VLNT = 10000;
export declare const HOLDER_THRESHOLD_WEI: bigint;
export declare const MIN_GOVERNANCE_VLNT = 1000;
export declare const MIN_GOVERNANCE_WEI: bigint;
export declare const BASE_AGENT_SLOT_LIMIT = 3;
export declare const HOLDER_AGENT_SLOT_LIMIT = 10;
export interface EvaluatedVlntStanding {
    tier: VlntStandingTier;
    feeBps: number;
    maxFeeBps: number;
    agentSlotLimit: number;
    governanceEligible: boolean;
    vlntHuman: string;
}
export declare function evaluateVlntStanding(vlntBalanceWei: bigint | string): EvaluatedVlntStanding;
export interface GovernanceBallotFields {
    proposalId: string;
    optionId: string;
    voterAddress: string;
    timestampIso: string;
}
export declare function buildGovernanceBallotMessage(input: GovernanceBallotFields): string;
export declare function parseGovernanceBallotMessage(message: string): (GovernanceBallotFields & {
    chainId: number;
}) | null;
/**
 * Directly queries Elysium Mainnet JSON-RPC (Chain ID 99901) to compute
 * live Native HYPE, Bridged USDC, and $VLNT balances plus Voluntas tier standing.
 */
export declare function fetchElysiumWalletStandingRpc(walletAddress: string, options?: {
    rpcUrl?: string;
    vlntContractAddress?: string;
    fetchImpl?: typeof fetch;
}): Promise<WalletStandingResponse>;
