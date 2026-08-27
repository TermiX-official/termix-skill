/**
 * SPL Token Utilities
 * Helpers for token balances, mint queries, and metadata
 */

import { SolanaClient, defaultSolanaClient } from './solanaClient.js';
import { POPULAR_SOLANA_TOKENS } from './jupiterSwap.js';
import { SplTokenBalance } from './types.js';

export class SplTokenService {
  private client: SolanaClient;

  constructor(client: SolanaClient = defaultSolanaClient) {
    this.client = client;
  }

  /**
   * Get SPL token info by mint address
   */
  public async getTokenInfo(mintAddress: string): Promise<{
    mint: string;
    symbol?: string;
    name?: string;
    decimals: number;
    supply?: string;
  }> {
    for (const [_, token] of Object.entries(POPULAR_SOLANA_TOKENS)) {
      if (token.mint === mintAddress) {
        return token;
      }
    }

    const accountInfo = await this.client.sendRpcRequest<any>('getAccountInfo', [
      mintAddress,
      { encoding: 'jsonParsed', commitment: 'confirmed' }
    ]);

    if (!accountInfo || !accountInfo.value) {
      throw new Error(`Token mint not found: ${mintAddress}`);
    }

    const parsed = accountInfo.value.data?.parsed;
    if (parsed && parsed.type === 'mint') {
      return {
        mint: mintAddress,
        decimals: parsed.info.decimals,
        supply: parsed.info.supply,
      };
    }

    return {
      mint: mintAddress,
      decimals: 9,
    };
  }

  /**
   * Get specific SPL token balance for a wallet
   */
  public async getSpecificTokenBalance(ownerAddress: string, mintAddress: string): Promise<SplTokenBalance | null> {
    const tokens = await this.client.getParsedTokenAccountsByOwner(ownerAddress);
    const found = tokens.find((t) => t.mint === mintAddress);
    return found || null;
  }
}

export const defaultSplTokenService = new SplTokenService();
