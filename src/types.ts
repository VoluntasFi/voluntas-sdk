export const ELYSIUM_CHAIN_ID = 99901 as const;
export const ELYSIUM_RPC_URL = "https://rpc.elysium.kinetiq.xyz";
export const ELYSIUM_EXPLORER_URL = "https://elysium.kinetiq.xyz";
export const VOLUNTAS_BASE_URL = "https://voluntas.trade";

export const NATIVE_HYPE_SENTINEL = "0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE";

export const ELYSIUM_VERIFIED_TOKENS = {
  HYPE: {
    symbol: "HYPE",
    address: NATIVE_HYPE_SENTINEL,
    decimals: 18,
  },
  USDC: {
    symbol: "USDC",
    address: "0xb47c4c8f73f009cc0c0d3f92b388d13e293f0b65",
    decimals: 6,
  },
  WHYPE: {
    symbol: "WHYPE",
    address: "0xba876237b0f021a6c6d852d6c26e107997cc5e81",
    decimals: 18,
  },
  KNTQ: {
    symbol: "KNTQ",
    address: "0xe45a355d9e9cad2ad85f2d03e3ee3102a036acf0",
    decimals: 18,
  },
  MONTRA: {
    symbol: "MONTRA",
    address: "0x063f7cc5339f92a5fd7baf3d22233044fda1f327",
    decimals: 18,
  },
  VOLTA: {
    symbol: "VOLTA",
    address: "0x0f79931689af199e7cf868ed1107bba2c83c68f7",
    decimals: 18,
  },
  PERP: {
    symbol: "PERP",
    address: "0x231e303fc99f8ff35fb089c707981e3767d4e6b7",
    decimals: 18,
  },
  BLOB: {
    symbol: "BLOB",
    address: "0x9a9815af521149e8d982791703a31bca2f95f534",
    decimals: 18,
  },
  AGORA: {
    symbol: "AGORA",
    address: "0x5e5df82d563fcf36b6f853c4d09f89e2d18825b4",
    decimals: 18,
  },
} as const;

export type OtcSide = "SELL" | "BUY";
export type VlntStandingTier = "standard" | "holder";

export interface LiveSpotSnapshot {
  pricesUsd: Record<string, number>;
  pricesByAddress?: Record<string, number>;
  volumes24hUsd?: Record<string, number>;
  poolLiquidityUsd?: Record<string, number>;
  poolLiquidityByAddress?: Record<string, number>;
  hypeSpotUsd: number;
  source: "elysium-dex" | "hyperliquid" | "fallback";
  updatedAt: string;
}

export interface OtcQuoteSimulationRequest {
  side?: OtcSide;
  baseSymbol?: string;
  quoteSymbol?: string;
  quantity?: string;
  holderTier?: boolean;
}

export interface OtcQuoteSimulationResponse {
  chainId: 99901;
  network: "Elysium Mainnet";
  side: OtcSide;
  baseToken: {
    symbol: string;
    address: string;
    decimals: number;
    priceUsd: number;
  };
  quoteToken: {
    symbol: string;
    address: string;
    decimals: number;
    priceUsd: number;
  };
  quantityHuman: string;
  quantityRaw: string;
  spotQuoteHuman: string;
  spotQuoteRaw: string;
  suggestedLimitHuman: string;
  feeBps: number;
  protocolFeeRaw: string;
  protocolFeeHuman: string;
  sellerNetRaw: string;
  sellerNetHuman: string;
  ammComparison: {
    poolLiquidityUsd: number;
    ammPriceImpactPct: number;
    ammTotalLossPct: number;
    ammEffectiveQuoteHuman: string;
    otcEffectiveQuoteHuman: string;
    netSavedUsd: number;
    exceedsPoolDepth: boolean;
  };
  rfqUrl: string;
}

export interface WalletStandingResponse {
  walletAddress: string;
  chainId: 99901;
  network: "Elysium Mainnet";
  blockNumber: number | null;
  tokenStatus: "live" | "pre_launch";
  vlntContractAddress: string | null;
  tier: VlntStandingTier;
  feeBps: number;
  maxFeeBps: number;
  holderThresholdVlnt: number;
  minGovernanceVlnt: number;
  agentSlotLimit: number;
  governanceEligible: boolean;
  balances: {
    hypeWei: string;
    hypeHuman: string;
    usdcAddress: string;
    usdcRaw: string;
    usdcHuman: string;
    vlntWei: string;
    vlntHuman: string;
  };
  checkedAt: string;
}

export interface PublicOtcMandate {
  id: string;
  name: string;
  side: OtcSide;
  chainId: number;
  baseTokenAddress: string;
  baseTokenSymbol: string;
  baseTokenDecimals: number;
  quoteTokenAddress: string;
  quoteTokenSymbol: string;
  quoteTokenDecimals: number;
  quantityRaw: string;
  strategy: "conservative" | "balanced" | "aggressive";
  status: string;
  expiresAt: string;
}

export interface PublicNetworkSnapshot {
  agents: PublicOtcMandate[];
  negotiations: Array<Record<string, unknown>>;
  stats: Record<string, unknown>;
  diagnostics: Record<string, unknown>;
  fetchedAt: string;
}

export interface GovernanceStateResponse {
  proposals: Array<{
    id: string;
    code: string;
    category: string;
    status: string;
    title: string;
    summary: string;
    quorumIntp: number;
    closesAtIso: string;
    totalVotesIntp: number;
    totalVoters: number;
    quorumPct: number;
    quorumReached: boolean;
    options: Array<{
      id: string;
      label: string;
      votesIntp: number;
      voterCount: number;
      sharePct: number;
      isLeading: boolean;
    }>;
  }>;
  recentBallots: Array<{
    proposalId: string;
    voterAddress: string;
    optionId: string;
    optionLabel: string;
    votingPowerIntp: number;
    signaturePreview: string;
    updatedAt: string;
  }>;
  totalUniqueVoters: number;
  totalVotingPowerCastIntp: number;
  minVotingPowerIntp: number;
  quorumTargetIntp: number;
  voterChoices?: Record<string, string>;
  updatedAt: string;
}
