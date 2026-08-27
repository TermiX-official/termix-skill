/**
 * Jupiter Aggregator v6 Integration
 * Fast, reliable DEX aggregation on Solana
 */

import { JupiterQuoteParams, JupiterQuoteResponse, JupiterSwapParams, JupiterSwapResponse } from './types.js';
import { logger } from '../utils/logger.js';

export const JUPITER_QUOTE_API = 'https://quote-api.jup.ag/v6/quote';
export const JUPITER_SWAP_API = 'https://quote-api.jup.ag/v6/swap';
export const JUPITER_TOKEN_LIST_API = 'https://token.jup.ag/strict';

export const POPULAR_SOLANA_TOKENS: Record<string, { mint: string; symbol: string; name: string; decimals: number }> = {
  SOL: {
    mint: 'So11111111111111111111111111111111111111112',
    symbol: 'SOL',
    name: 'Wrapped SOL',
    decimals: 9,
  },
  USDC: {
    mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
    symbol: 'USDC',
    name: 'USD Coin',
    decimals: 6,
  },
  USDT: {
    mint: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
    symbol: 'USDT',
    name: 'USDT',
    decimals: 6,
  },
  BONK: {
    mint: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
    symbol: 'BONK',
    name: 'Bonk',
    decimals: 5,
  },
  JUP: {
    mint: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',
    symbol: 'JUP',
    name: 'Jupiter',
    decimals: 6,
  },
  WIF: {
    mint: 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm',
    symbol: 'WIF',
    name: 'dogwifhat',
    decimals: 6,
  },
};

export class JupiterService {
  /**
   * Fetch optimal swap quote from Jupiter Aggregator v6
   */
  public async getQuote(params: JupiterQuoteParams): Promise<JupiterQuoteResponse> {
    const url = new URL(JUPITER_QUOTE_API);
    url.searchParams.set('inputMint', params.inputMint);
    url.searchParams.set('outputMint', params.outputMint);
    url.searchParams.set('amount', params.amount.toString());

    if (params.slippageBps !== undefined) {
      url.searchParams.set('slippageBps', params.slippageBps.toString());
    } else {
      url.searchParams.set('slippageBps', '50'); // Default 0.5%
    }

    if (params.swapMode) {
      url.searchParams.set('swapMode', params.swapMode);
    }
    if (params.onlyDirectRoutes) {
      url.searchParams.set('onlyDirectRoutes', 'true');
    }

    logger.info(`Fetching Jupiter quote for ${params.inputMint} -> ${params.outputMint} (Amount: ${params.amount})`);

    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Jupiter Quote API failed (${response.status}): ${errorText}`);
    }

    const quote = (await response.json()) as JupiterQuoteResponse;
    return quote;
  }

  /**
   * Build serialized swap transaction using Jupiter quote
   */
  public async getSwapTransaction(params: JupiterSwapParams): Promise<JupiterSwapResponse> {
    const payload = {
      quoteResponse: params.quoteResponse,
      userPublicKey: params.userPublicKey,
      wrapAndUnwrapSol: params.wrapAndUnwrapSol ?? true,
      useSharedAccounts: params.useSharedAccounts ?? true,
      feeAccount: params.feeAccount,
      computeUnitPriceMicroLamports: params.computeUnitPriceMicroLamports,
    };

    logger.info(`Building Jupiter swap transaction for user ${params.userPublicKey}`);

    const response = await fetch(JUPITER_SWAP_API, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Jupiter Swap API failed (${response.status}): ${errorText}`);
    }

    const swapRes = (await response.json()) as JupiterSwapResponse;
    return swapRes;
  }

  /**
   * Helper: Resolve token symbol or address to mint string
   */
  public resolveMint(symbolOrAddress: string): string {
    const upper = symbolOrAddress.trim().toUpperCase();
    if (POPULAR_SOLANA_TOKENS[upper]) {
      return POPULAR_SOLANA_TOKENS[upper].mint;
    }
    return symbolOrAddress.trim();
  }
}

export const defaultJupiterService = new JupiterService();
