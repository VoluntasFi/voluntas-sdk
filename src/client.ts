import {
  VOLUNTAS_BASE_URL,
  type GovernanceStateResponse,
  type LiveSpotSnapshot,
  type OtcQuoteSimulationRequest,
  type OtcQuoteSimulationResponse,
  type PublicNetworkSnapshot,
  type WalletStandingResponse,
} from "./types.js";

export interface VoluntasClientOptions {
  baseUrl?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

export class VoluntasReadOnlyClient {
  public readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;

  constructor(options?: VoluntasClientOptions) {
    this.baseUrl = (options?.baseUrl || VOLUNTAS_BASE_URL).replace(/\/+$/, "");
    this.fetchImpl = options?.fetchImpl || globalThis.fetch;
    this.timeoutMs = options?.timeoutMs ?? 10_000;
  }

  private async requestJson<T>(pathname: string, init?: RequestInit): Promise<T> {
    const res = await this.fetchImpl(`${this.baseUrl}${pathname}`, {
      ...init,
      headers: {
        Accept: "application/json",
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...(init?.headers || {}),
      },
      signal: AbortSignal.timeout(this.timeoutMs),
    });
    const text = await res.text();
    const parsed = text ? (JSON.parse(text) as T & { error?: string }) : ({} as T);
    if (!res.ok) {
      const errMsg =
        typeof (parsed as { error?: string })?.error === "string"
          ? (parsed as { error: string }).error
          : `HTTP ${res.status}`;
      throw new Error(`Voluntas API error (${pathname}): ${errMsg}`);
    }
    return parsed as T;
  }

  async getSpotPrices(customTokenAddresses?: readonly string[]): Promise<LiveSpotSnapshot> {
    const clean = (customTokenAddresses || [])
      .map((a) => a.trim().toLowerCase())
      .filter((a) => /^0x[a-f0-9]{40}$/.test(a))
      .slice(0, 4);
    const qs = clean.length > 0 ? `?tokens=${encodeURIComponent(clean.join(","))}` : "";
    return this.requestJson<LiveSpotSnapshot>(`/api/spot${qs}`);
  }

  async simulateOtcQuote(
    input: OtcQuoteSimulationRequest
  ): Promise<OtcQuoteSimulationResponse> {
    const qs = new URLSearchParams();
    if (input.side) qs.set("side", input.side);
    if (input.baseSymbol) qs.set("base", input.baseSymbol);
    if (input.quoteSymbol) qs.set("quote", input.quoteSymbol);
    if (input.quantity) qs.set("quantity", input.quantity);
    if (input.holderTier) qs.set("holderTier", "1");
    return this.requestJson<OtcQuoteSimulationResponse>(
      `/api/quote/simulate?${qs.toString()}`
    );
  }

  async getWalletStanding(walletAddress: string): Promise<WalletStandingResponse> {
    const clean = walletAddress.trim();
    if (!/^0x[a-fA-F0-9]{40}$/.test(clean)) {
      throw new Error(`Invalid EVM wallet address: ${walletAddress}`);
    }
    return this.requestJson<WalletStandingResponse>(
      `/api/token/standing?wallet=${encodeURIComponent(clean)}`
    );
  }

  async getNetworkSnapshot(): Promise<PublicNetworkSnapshot> {
    return this.requestJson<PublicNetworkSnapshot>("/api/network");
  }

  async getGovernanceState(voterAddress?: string): Promise<GovernanceStateResponse> {
    const qs =
      voterAddress && /^0x[a-fA-F0-9]{40}$/.test(voterAddress.trim())
        ? `?voter=${encodeURIComponent(voterAddress.trim())}`
        : "";
    return this.requestJson<GovernanceStateResponse>(`/api/governance${qs}`);
  }

  async getOpenApiSpec(): Promise<Record<string, unknown>> {
    return this.requestJson<Record<string, unknown>>("/openapi.json");
  }
}
