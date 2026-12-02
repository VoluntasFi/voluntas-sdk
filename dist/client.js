import { VOLUNTAS_BASE_URL, } from "./types.js";
export class VoluntasReadOnlyClient {
    baseUrl;
    fetchImpl;
    timeoutMs;
    constructor(options) {
        this.baseUrl = (options?.baseUrl || VOLUNTAS_BASE_URL).replace(/\/+$/, "");
        this.fetchImpl = options?.fetchImpl || globalThis.fetch;
        this.timeoutMs = options?.timeoutMs ?? 10_000;
    }
    async requestJson(pathname, init) {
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
        const parsed = text ? JSON.parse(text) : {};
        if (!res.ok) {
            const errMsg = typeof parsed?.error === "string"
                ? parsed.error
                : `HTTP ${res.status}`;
            throw new Error(`Voluntas API error (${pathname}): ${errMsg}`);
        }
        return parsed;
    }
    async getSpotPrices(customTokenAddresses) {
        const clean = (customTokenAddresses || [])
            .map((a) => a.trim().toLowerCase())
            .filter((a) => /^0x[a-f0-9]{40}$/.test(a))
            .slice(0, 4);
        const qs = clean.length > 0 ? `?tokens=${encodeURIComponent(clean.join(","))}` : "";
        return this.requestJson(`/api/spot${qs}`);
    }
    async simulateOtcQuote(input) {
        const qs = new URLSearchParams();
        if (input.side)
            qs.set("side", input.side);
        if (input.baseSymbol)
            qs.set("base", input.baseSymbol);
        if (input.quoteSymbol)
            qs.set("quote", input.quoteSymbol);
        if (input.quantity)
            qs.set("quantity", input.quantity);
        if (input.holderTier)
            qs.set("holderTier", "1");
        return this.requestJson(`/api/quote/simulate?${qs.toString()}`);
    }
    async getWalletStanding(walletAddress) {
        const clean = walletAddress.trim();
        if (!/^0x[a-fA-F0-9]{40}$/.test(clean)) {
            throw new Error(`Invalid EVM wallet address: ${walletAddress}`);
        }
        return this.requestJson(`/api/token/standing?wallet=${encodeURIComponent(clean)}`);
    }
    async getNetworkSnapshot() {
        return this.requestJson("/api/network");
    }
    async getGovernanceState(voterAddress) {
        const qs = voterAddress && /^0x[a-fA-F0-9]{40}$/.test(voterAddress.trim())
            ? `?voter=${encodeURIComponent(voterAddress.trim())}`
            : "";
        return this.requestJson(`/api/governance${qs}`);
    }
    async getOpenApiSpec() {
        return this.requestJson("/openapi.json");
    }
}
