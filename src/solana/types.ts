/**
 * Solana Module Types and Interfaces
 */

export interface SolanaClusterConfig {
  cluster: 'mainnet-beta' | 'devnet' | 'testnet';
  rpcUrl: string;
  wsUrl?: string;
}

export interface SolanaWalletBalance {
  address: string;
  lamports: number;
  sol: number;
  tokens: SplTokenBalance[];
}

export interface SplTokenBalance {
  mint: string;
  symbol?: string;
  name?: string;
  decimals: number;
  amount: string;
  uiAmount: number;
  tokenAccount: string;
}

export interface JupiterQuoteParams {
  inputMint: string;
  outputMint: string;
  amount: string | number; // in atomic units
  slippageBps?: number; // basis points, e.g. 50 = 0.5%
  swapMode?: 'ExactIn' | 'ExactOut';
  onlyDirectRoutes?: boolean;
}

export interface JupiterQuoteResponse {
  inputMint: string;
  inAmount: string;
  outputMint: string;
  outAmount: string;
  otherAmountThreshold: string;
  swapMode: string;
  slippageBps: number;
  priceImpactPct: string;
  routePlan: Array<{
    swapInfo: {
      ammKey: string;
      label: string;
      inputMint: string;
      outputMint: string;
      inAmount: string;
      outAmount: string;
      feeAmount: string;
      feeMint: string;
    };
    percent: number;
  }>;
  contextSlot?: number;
  timeTaken?: number;
}

export interface JupiterSwapParams {
  quoteResponse: JupiterQuoteResponse;
  userPublicKey: string;
  wrapAndUnwrapSol?: boolean;
  useSharedAccounts?: boolean;
  feeAccount?: string;
  computeUnitPriceMicroLamports?: number;
}

export interface JupiterSwapResponse {
  swapTransaction: string; // Base64 encoded serialized transaction
  lastValidBlockHeight: number;
  prioritizationFeeLamports?: number;
}

export interface PumpFunTokenInfo {
  mint: string;
  name: string;
  symbol: string;
  description?: string;
  imageUri?: string;
  creator: string;
  bondingCurve: string;
  associatedBondingCurve: string;
  virtualSolReserves: string;
  virtualTokenReserves: string;
  realSolReserves: string;
  realTokenReserves: string;
  tokenTotalSupply: string;
  complete: boolean;
  marketCapSol: number;
}

export interface RaydiumPoolInfo {
  id: string;
  baseMint: string;
  quoteMint: string;
  lpMint: string;
  baseDecimals: number;
  quoteDecimals: number;
  baseSymbol?: string;
  quoteSymbol?: string;
  price: number;
  liquidity: number;
  volume24h?: number;
}
