import { type GovernanceStateResponse, type LiveSpotSnapshot, type OtcQuoteSimulationRequest, type OtcQuoteSimulationResponse, type PublicNetworkSnapshot, type WalletStandingResponse } from "./types.js";
export interface VoluntasClientOptions {
    baseUrl?: string;
    fetchImpl?: typeof fetch;
    timeoutMs?: number;
}
export declare class VoluntasReadOnlyClient {
    readonly baseUrl: string;
    private readonly fetchImpl;
    private readonly timeoutMs;
    constructor(options?: VoluntasClientOptions);
    private requestJson;
    getSpotPrices(customTokenAddresses?: readonly string[]): Promise<LiveSpotSnapshot>;
    simulateOtcQuote(input: OtcQuoteSimulationRequest): Promise<OtcQuoteSimulationResponse>;
    getWalletStanding(walletAddress: string): Promise<WalletStandingResponse>;
    getNetworkSnapshot(): Promise<PublicNetworkSnapshot>;
    getGovernanceState(voterAddress?: string): Promise<GovernanceStateResponse>;
    getOpenApiSpec(): Promise<Record<string, unknown>>;
}
