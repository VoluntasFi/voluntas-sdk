import {
  DEFAULT_BASE_FEE_BPS,
  DEFAULT_HOLDER_FEE_BPS,
  HARD_MAX_FEE_BPS,
  formatTokenUnitsExact,
} from "./math.js";
import {
  ELYSIUM_CHAIN_ID,
  ELYSIUM_RPC_URL,
  ELYSIUM_VERIFIED_TOKENS,
  type VlntStandingTier,
  type WalletStandingResponse,
} from "./types.js";

export const HOLDER_THRESHOLD_VLNT = 10_000;
export const HOLDER_THRESHOLD_WEI = 10_000n * 10n ** 18n;
export const MIN_GOVERNANCE_VLNT = 1_000;
export const MIN_GOVERNANCE_WEI = 1_000n * 10n ** 18n;
export const BASE_AGENT_SLOT_LIMIT = 3;
export const HOLDER_AGENT_SLOT_LIMIT = 10;

export interface EvaluatedVlntStanding {
  tier: VlntStandingTier;
  feeBps: number;
  maxFeeBps: number;
  agentSlotLimit: number;
  governanceEligible: boolean;
  vlntHuman: string;
}

export function evaluateVlntStanding(vlntBalanceWei: bigint | string): EvaluatedVlntStanding {
  const wei =
    typeof vlntBalanceWei === "string" ? BigInt(vlntBalanceWei) : vlntBalanceWei;
  if (wei < 0n) {
    throw new Error("Balance cannot be negative");
  }
  const isHolder = wei >= HOLDER_THRESHOLD_WEI;
  const governanceEligible = wei >= MIN_GOVERNANCE_WEI;

  return {
    tier: isHolder ? "holder" : "standard",
    feeBps: isHolder ? DEFAULT_HOLDER_FEE_BPS : DEFAULT_BASE_FEE_BPS,
    maxFeeBps: HARD_MAX_FEE_BPS,
    agentSlotLimit: isHolder ? HOLDER_AGENT_SLOT_LIMIT : BASE_AGENT_SLOT_LIMIT,
    governanceEligible,
    vlntHuman: formatTokenUnitsExact(wei, 18),
  };
}

export interface GovernanceBallotFields {
  proposalId: string;
  optionId: string;
  voterAddress: string;
  timestampIso: string;
}

export function buildGovernanceBallotMessage(input: GovernanceBallotFields): string {
  return [
    "Voluntas Protocol Governance Ballot",
    `Network: Elysium Mainnet (${ELYSIUM_CHAIN_ID})`,
    `Proposal: ${input.proposalId.trim().toUpperCase()}`,
    `Option: ${input.optionId.trim()}`,
    `Voter: ${input.voterAddress.trim().toLowerCase()}`,
    `Timestamp: ${input.timestampIso.trim()}`,
    "Statement: 1 $VLNT = 1 Vote. Zero token lockup and zero gas. Signing casts or updates my on-chain governance ballot and never authorizes token transfers.",
  ].join("\n");
}

export function parseGovernanceBallotMessage(
  message: string
): (GovernanceBallotFields & { chainId: number }) | null {
  if (!message || typeof message !== "string") return null;
  const lines = message.replace(/\r\n/g, "\n").split("\n");
  if (lines[0]?.trim() !== "Voluntas Protocol Governance Ballot") return null;

  const map = new Map<string, string>();
  for (const line of lines.slice(1)) {
    const idx = line.indexOf(":");
    if (idx <= 0) continue;
    map.set(line.slice(0, idx).trim(), line.slice(idx + 1).trim());
  }

  const net = map.get("Network") || "";
  const chainMatch = net.match(/\((\d+)\)/);
  const chainId = chainMatch ? Number.parseInt(chainMatch[1], 10) : NaN;
  const proposalId = (map.get("Proposal") || "").toUpperCase();
  const optionId = map.get("Option") || "";
  const voterAddress = (map.get("Voter") || "").toLowerCase();
  const timestampIso = map.get("Timestamp") || "";

  if (
    !Number.isFinite(chainId) ||
    !proposalId ||
    !optionId ||
    !/^0x[a-f0-9]{40}$/.test(voterAddress) ||
    !timestampIso
  ) {
    return null;
  }

  return { proposalId, optionId, voterAddress, timestampIso, chainId };
}

async function rpcHexCall(
  rpcUrl: string,
  method: string,
  params: unknown[],
  fetchImpl: typeof fetch
): Promise<string | null> {
  const res = await fetchImpl(rpcUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  if (!res.ok) return null;
  const json = (await res.json()) as { result?: string };
  return typeof json?.result === "string" && json.result.startsWith("0x")
    ? json.result
    : null;
}

/**
 * Directly queries Elysium Mainnet JSON-RPC (Chain ID 99901) to compute
 * live Native HYPE, Bridged USDC, and $VLNT balances plus Voluntas tier standing.
 */
export async function fetchElysiumWalletStandingRpc(
  walletAddress: string,
  options?: {
    rpcUrl?: string;
    vlntContractAddress?: string;
    fetchImpl?: typeof fetch;
  }
): Promise<WalletStandingResponse> {
  const cleanWallet = walletAddress.trim().toLowerCase();
  if (!/^0x[a-f0-9]{40}$/.test(cleanWallet)) {
    throw new Error(`Invalid EVM wallet address: ${walletAddress}`);
  }
  const rpcUrl = options?.rpcUrl || ELYSIUM_RPC_URL;
  const fetchFn = options?.fetchImpl || globalThis.fetch;
  const vlntCa = (options?.vlntContractAddress || "").trim().toLowerCase();
  const hasVlntCa = /^0x[a-f0-9]{40}$/.test(vlntCa);
  const callData = `0x70a08231${cleanWallet.slice(2).padStart(64, "0")}`;

  const [blockHex, hypeHex, usdcHex, vlntHex] = await Promise.all([
    rpcHexCall(rpcUrl, "eth_blockNumber", [], fetchFn),
    rpcHexCall(rpcUrl, "eth_getBalance", [cleanWallet, "latest"], fetchFn),
    rpcHexCall(
      rpcUrl,
      "eth_call",
      [{ to: ELYSIUM_VERIFIED_TOKENS.USDC.address, data: callData }, "latest"],
      fetchFn
    ),
    hasVlntCa
      ? rpcHexCall(rpcUrl, "eth_call", [{ to: vlntCa, data: callData }, "latest"], fetchFn)
      : Promise.resolve(null),
  ]);

  const blockNumber =
    blockHex && blockHex !== "0x" ? Number.parseInt(blockHex, 16) : null;
  const hypeWei = hypeHex && hypeHex !== "0x" ? BigInt(hypeHex) : 0n;
  const usdcRaw = usdcHex && usdcHex !== "0x" ? BigInt(usdcHex) : 0n;
  const vlntWei = vlntHex && vlntHex !== "0x" ? BigInt(vlntHex) : 0n;

  const standing = evaluateVlntStanding(hasVlntCa ? vlntWei : 0n);

  return {
    walletAddress: cleanWallet,
    chainId: ELYSIUM_CHAIN_ID,
    network: "Elysium Mainnet",
    blockNumber: Number.isFinite(blockNumber) ? blockNumber : null,
    tokenStatus: hasVlntCa ? "live" : "pre_launch",
    vlntContractAddress: hasVlntCa ? vlntCa : null,
    tier: standing.tier,
    feeBps: standing.feeBps,
    maxFeeBps: standing.maxFeeBps,
    holderThresholdVlnt: HOLDER_THRESHOLD_VLNT,
    minGovernanceVlnt: MIN_GOVERNANCE_VLNT,
    agentSlotLimit: standing.agentSlotLimit,
    governanceEligible: standing.governanceEligible,
    balances: {
      hypeWei: hypeWei.toString(),
      hypeHuman: formatTokenUnitsExact(hypeWei, 18),
      usdcAddress: ELYSIUM_VERIFIED_TOKENS.USDC.address,
      usdcRaw: usdcRaw.toString(),
      usdcHuman: formatTokenUnitsExact(usdcRaw, 6),
      vlntWei: vlntWei.toString(),
      vlntHuman: standing.vlntHuman,
    },
    checkedAt: new Date().toISOString(),
  };
}
