/**
 * Solana RPC Client Implementation
 * Lightweight, fetch-based RPC client for Solana network interaction
 */

import { SolanaClusterConfig, SolanaWalletBalance, SplTokenBalance } from './types.js';
import { logger } from '../utils/logger.js';

export const DEFAULT_MAINNET_RPC = process.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';
export const DEFAULT_DEVNET_RPC = process.env.SOLANA_DEVNET_RPC_URL || 'https://api.devnet.solana.com';

export class SolanaClient {
  private rpcUrl: string;
  private cluster: 'mainnet-beta' | 'devnet' | 'testnet';

  constructor(config?: Partial<SolanaClusterConfig>) {
    this.cluster = config?.cluster || (process.env.SOLANA_NETWORK === 'devnet' ? 'devnet' : 'mainnet-beta');
    this.rpcUrl = config?.rpcUrl || (this.cluster === 'devnet' ? DEFAULT_DEVNET_RPC : DEFAULT_MAINNET_RPC);
  }

  public getRpcUrl(): string {
    return this.rpcUrl;
  }

  public getCluster(): string {
    return this.cluster;
  }

  /**
   * Execute raw Solana JSON-RPC request
   */
  public async sendRpcRequest<T>(method: string, params: any[] = []): Promise<T> {
    const payload = {
      jsonrpc: '2.0',
      id: Math.floor(Math.random() * 1000000),
      method,
      params,
    };

    try {
      const response = await fetch(this.rpcUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`Solana RPC HTTP Error: ${response.status} ${response.statusText}`);
      }

      const data = (await response.json()) as any;

      if (data.error) {
        throw new Error(`Solana RPC Error [${data.error.code}]: ${data.error.message}`);
      }

      return data.result as T;
    } catch (error: any) {
      logger.error(`Solana RPC call failed [${method}]:`, error.message);
      throw error;
    }
  }

  /**
   * Get SOL balance in lamports and SOL for a given address
   */
  public async getBalance(address: string): Promise<{ lamports: number; sol: number }> {
    const res = await this.sendRpcRequest<{ value: number }>('getBalance', [address, { commitment: 'confirmed' }]);
    const lamports = res.value || 0;
    return {
      lamports,
      sol: lamports / 1e9,
    };
  }

  /**
   * Fetch all SPL token accounts owned by the given address
   */
  public async getParsedTokenAccountsByOwner(ownerAddress: string): Promise<SplTokenBalance[]> {
    const TOKEN_PROGRAM_ID = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
    
    try {
      const res = await this.sendRpcRequest<{
        value: Array<{
          pubkey: string;
          account: {
            data: {
              parsed: {
                info: {
                  isNative: boolean;
                  mint: string;
                  owner: string;
                  state: string;
                  tokenAmount: {
                    amount: string;
                    decimals: number;
                    uiAmount: number;
                    uiAmountString: string;
                  };
                };
                type: string;
              };
            };
          };
        }>;
      }>('getTokenAccountsByOwner', [
        ownerAddress,
        { programId: TOKEN_PROGRAM_ID },
        { encoding: 'jsonParsed', commitment: 'confirmed' }
      ]);

      if (!res || !res.value) {
        return [];
      }

      return res.value.map((item) => {
        const info = item.account.data.parsed.info;
        return {
          mint: info.mint,
          decimals: info.tokenAmount.decimals,
          amount: info.tokenAmount.amount,
          uiAmount: info.tokenAmount.uiAmount || 0,
          tokenAccount: item.pubkey,
        };
      });
    } catch (error) {
      logger.warn(`Could not fetch SPL tokens for ${ownerAddress}:`, error);
      return [];
    }
  }

  /**
   * Get comprehensive wallet balance (SOL + SPL tokens)
   */
  public async getWalletBalance(address: string): Promise<SolanaWalletBalance> {
    const solData = await this.getBalance(address);
    const tokens = await this.getParsedTokenAccountsByOwner(address);

    return {
      address,
      lamports: solData.lamports,
      sol: solData.sol,
      tokens,
    };
  }

  /**
   * Get latest blockhash for transaction construction
   */
  public async getLatestBlockhash(): Promise<{ blockhash: string; lastValidBlockHeight: number }> {
    const res = await this.sendRpcRequest<{
      value: {
        blockhash: string;
        lastValidBlockHeight: number;
      };
    }>('getLatestBlockhash', [{ commitment: 'confirmed' }]);

    return res.value;
  }

  /**
   * Broadcast a signed serialized transaction (Base64 or Base58)
   */
  public async sendRawTransaction(encodedTransaction: string, encoding: 'base64' | 'base58' = 'base64'): Promise<string> {
    const txSignature = await this.sendRpcRequest<string>('sendTransaction', [
      encodedTransaction,
      {
        encoding,
        skipPreflight: false,
        preflightCommitment: 'confirmed',
        maxRetries: 3,
      },
    ]);

    return txSignature;
  }
}

export const defaultSolanaClient = new SolanaClient();
