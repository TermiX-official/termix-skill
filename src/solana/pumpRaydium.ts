/**
 * Pump.fun and Raydium Integration Adapter
 * Analytics and pool queries for Solana meme and DeFi ecosystems
 */

import { PumpFunTokenInfo, RaydiumPoolInfo } from './types.js';
import { logger } from '../utils/logger.js';

export const PUMP_FUN_API_BASE = 'https://frontend-api.pump.fun';
export const RAYDIUM_API_BASE = 'https://api-v3.raydium.io';

export class PumpRaydiumService {
  /**
   * Fetch Pump.fun token info, bonding curve progress and liquidity
   */
  public async getPumpFunToken(mint: string): Promise<PumpFunTokenInfo | null> {
    try {
      const url = `${PUMP_FUN_API_BASE}/coins/${mint}`;
      const response = await fetch(url, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });

      if (!response.ok) {
        if (response.status === 404) return null;
        throw new Error(`Pump.fun API error: ${response.status}`);
      }

      const data = (await response.json()) as any;
      const virtualSolReserves = data.virtual_sol_reserves || '0';
      const virtualTokenReserves = data.virtual_token_reserves || '1';
      
      const solReservesNum = Number(virtualSolReserves) / 1e9;
      const tokenReservesNum = Number(virtualTokenReserves) / 1e6;
      const priceInSol = tokenReservesNum > 0 ? solReservesNum / tokenReservesNum : 0;
      const totalSupply = Number(data.total_supply || 1000000000000000) / 1e6;
      const marketCapSol = priceInSol * totalSupply;

      return {
        mint: data.mint,
        name: data.name,
        symbol: data.symbol,
        description: data.description,
        imageUri: data.image_uri,
        creator: data.creator,
        bondingCurve: data.bonding_curve,
        associatedBondingCurve: data.associated_bonding_curve,
        virtualSolReserves: data.virtual_sol_reserves,
        virtualTokenReserves: data.virtual_token_reserves,
        realSolReserves: data.real_sol_reserves,
        realTokenReserves: data.real_token_reserves,
        tokenTotalSupply: data.total_supply,
        complete: Boolean(data.complete),
        marketCapSol,
      };
    } catch (error: any) {
      logger.warn(`Failed to fetch Pump.fun token for mint ${mint}:`, error.message);
      return null;
    }
  }

  /**
   * Fetch Raydium Pool Information for a pair / mint
   */
  public async getRaydiumPools(mint1: string, mint2?: string): Promise<RaydiumPoolInfo[]> {
    try {
      const url = new URL(`${RAYDIUM_API_BASE}/pools/info/mint`);
      url.searchParams.set('mint1', mint1);
      if (mint2) {
        url.searchParams.set('mint2', mint2);
      }
      url.searchParams.set('poolType', 'all');
      url.searchParams.set('poolSortField', 'liquidity');
      url.searchParams.set('sortType', 'desc');
      url.searchParams.set('pageSize', '5');
      url.searchParams.set('page', '1');

      const response = await fetch(url.toString(), {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });

      if (!response.ok) {
        throw new Error(`Raydium API error: ${response.status}`);
      }

      const json = (await response.json()) as any;
      if (!json.data || !Array.isArray(json.data.data)) {
        return [];
      }

      return json.data.data.map((pool: any) => ({
        id: pool.id,
        baseMint: pool.mintA?.address || '',
        quoteMint: pool.mintB?.address || '',
        lpMint: pool.lpMint?.address || '',
        baseDecimals: pool.mintA?.decimals || 9,
        quoteDecimals: pool.mintB?.decimals || 6,
        baseSymbol: pool.mintA?.symbol,
        quoteSymbol: pool.mintB?.symbol,
        price: pool.price || 0,
        liquidity: pool.tvl || 0,
        volume24h: pool.day?.volume || 0,
      }));
    } catch (error: any) {
      logger.warn(`Failed to fetch Raydium pools for ${mint1}:`, error.message);
      return [];
    }
  }
}

export const defaultPumpRaydiumService = new PumpRaydiumService();
