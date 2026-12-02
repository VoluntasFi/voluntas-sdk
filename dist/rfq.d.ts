import { type OtcSide } from "./types.js";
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
export declare function buildRfqDealUrl(input: RfqDealInput): string;
export declare function parseRfqDealUrl(urlOrQuery: string): {
    id?: string;
    side: OtcSide;
    baseSymbol: string;
    quoteSymbol: string;
    quantity: string;
    makerWallet?: string;
    isPrivate: boolean;
};
