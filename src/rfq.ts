import { VOLUNTAS_BASE_URL, type OtcSide } from "./types.js";

export interface RfqDealInput {
  id?: string;
  side: OtcSide;
  baseSymbol: string;
  baseAddress?: string;
  baseDecimals?: number;
  quoteSymbol: string;
  quoteAddress?: string;
  quoteDecimals?: number;
  quantity: string;
  makerWallet?: string;
  isPrivate?: boolean;
  origin?: string;
}

export function buildRfqDealUrl(input: RfqDealInput): string {
  const qs = new URLSearchParams();
  if (input.id) qs.set("id", input.id);
  qs.set("side", input.side === "BUY" ? "BUY" : "SELL");
  qs.set("base", input.baseSymbol.trim().toUpperCase().replace(/^\$/, ""));
  if (input.baseAddress) qs.set("baseAddr", input.baseAddress.trim());
  if (typeof input.baseDecimals === "number") {
    qs.set("baseDec", String(input.baseDecimals));
  }
  qs.set("quote", input.quoteSymbol.trim().toUpperCase().replace(/^\$/, ""));
  if (input.quoteAddress) qs.set("quoteAddr", input.quoteAddress.trim());
  if (typeof input.quoteDecimals === "number") {
    qs.set("quoteDec", String(input.quoteDecimals));
  }
  qs.set("qty", input.quantity.replace(/,/g, "").trim());
  if (input.makerWallet && /^0x[a-fA-F0-9]{40}$/.test(input.makerWallet.trim())) {
    qs.set("maker", input.makerWallet.trim());
  }
  if (input.isPrivate) {
    qs.set("priv", "1");
  }
  const base = (input.origin || VOLUNTAS_BASE_URL).replace(/\/+$/, "");
  return `${base}/rfq?${qs.toString()}`;
}

export function parseRfqDealUrl(urlOrQuery: string): {
  id?: string;
  side: OtcSide;
  baseSymbol: string;
  quoteSymbol: string;
  quantity: string;
  makerWallet?: string;
  isPrivate: boolean;
} {
  const qs = urlOrQuery.includes("?")
    ? new URLSearchParams(urlOrQuery.slice(urlOrQuery.indexOf("?") + 1))
    : new URLSearchParams(urlOrQuery);

  const side: OtcSide =
    (qs.get("side") || "SELL").trim().toUpperCase() === "BUY" ? "BUY" : "SELL";
  const baseSymbol = (qs.get("base") || "HYPE").trim().toUpperCase();
  const quoteSymbol = (qs.get("quote") || "USDC").trim().toUpperCase();
  const quantity = (qs.get("qty") || "100").replace(/,/g, "").trim();
  const makerRaw = (qs.get("maker") || "").trim();
  const makerWallet = /^0x[a-fA-F0-9]{40}$/.test(makerRaw) ? makerRaw : undefined;

  return {
    id: qs.get("id") || undefined,
    side,
    baseSymbol,
    quoteSymbol,
    quantity,
    makerWallet,
    isPrivate: qs.get("priv") === "1" || Boolean(makerWallet),
  };
}
