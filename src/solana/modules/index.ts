/**
 * Solana Module Registration for MCP Server
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { defaultSolanaClient } from '../solanaClient.js';
import { defaultJupiterService } from '../jupiterSwap.js';
import { defaultPumpRaydiumService } from '../pumpRaydium.js';
import { defaultSplTokenService } from '../splToken.js';
import { logger } from '../../utils/logger.js';

export function registerSolanaModule(server: McpServer) {
  logger.info('Registering Solana tools...');

  // Tool: solana_get_balance
  server.tool(
    'solana_get_balance',
    'Get SOL balance and all SPL token holdings for a Solana wallet address',
    {
      address: z.string().describe('Solana base58 wallet address'),
    },
    async ({ address }) => {
      try {
        const balance = await defaultSolanaClient.getWalletBalance(address);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  status: 'success',
                  network: defaultSolanaClient.getCluster(),
                  wallet: address,
                  solBalance: balance.sol,
                  lamports: balance.lamports,
                  splTokensCount: balance.tokens.length,
                  splTokens: balance.tokens,
                },
                null,
                2
              ),
            },
          ],
        };
      } catch (error: any) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ status: 'error', message: error.message }) }],
          isError: true,
        };
      }
    }
  );

  // Tool: solana_jupiter_quote
  server.tool(
    'solana_jupiter_quote',
    'Get optimal DEX swap quote on Solana via Jupiter Aggregator v6',
    {
      inputToken: z.string().describe('Input token symbol (e.g. SOL, USDC, BONK) or mint address'),
      outputToken: z.string().describe('Output token symbol or mint address'),
      amount: z.string().describe('Input token amount in atomic units (e.g., lamports for SOL) or decimal string'),
      slippageBps: z.number().optional().describe('Slippage tolerance in basis points (50 = 0.5%)'),
    },
    async ({ inputToken, outputToken, amount, slippageBps }) => {
      try {
        const inputMint = defaultJupiterService.resolveMint(inputToken);
        const outputMint = defaultJupiterService.resolveMint(outputToken);

        const quote = await defaultJupiterService.getQuote({
          inputMint,
          outputMint,
          amount,
          slippageBps: slippageBps || 50,
        });

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  status: 'success',
                  inputMint,
                  outputMint,
                  inAmount: quote.inAmount,
                  outAmount: quote.outAmount,
                  priceImpactPct: quote.priceImpactPct,
                  routesCount: quote.routePlan.length,
                  routePlan: quote.routePlan,
                },
                null,
                2
              ),
            },
          ],
        };
      } catch (error: any) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ status: 'error', message: error.message }) }],
          isError: true,
        };
      }
    }
  );

  // Tool: solana_jupiter_swap
  server.tool(
    'solana_jupiter_swap',
    'Build a ready-to-sign serialized Solana swap transaction using Jupiter quote',
    {
      userPublicKey: z.string().describe('User Solana wallet public key (Base58)'),
      inputToken: z.string().describe('Input token symbol or mint address'),
      outputToken: z.string().describe('Output token symbol or mint address'),
      amount: z.string().describe('Amount in atomic units'),
      slippageBps: z.number().optional().describe('Slippage in bps'),
    },
    async ({ userPublicKey, inputToken, outputToken, amount, slippageBps }) => {
      try {
        const inputMint = defaultJupiterService.resolveMint(inputToken);
        const outputMint = defaultJupiterService.resolveMint(outputToken);

        const quote = await defaultJupiterService.getQuote({
          inputMint,
          outputMint,
          amount,
          slippageBps: slippageBps || 50,
        });

        const swapTx = await defaultJupiterService.getSwapTransaction({
          quoteResponse: quote,
          userPublicKey,
          wrapAndUnwrapSol: true,
        });

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  status: 'success',
                  serializedTransaction: swapTx.swapTransaction,
                  lastValidBlockHeight: swapTx.lastValidBlockHeight,
                  quoteDetails: {
                    inAmount: quote.inAmount,
                    outAmount: quote.outAmount,
                    priceImpactPct: quote.priceImpactPct,
                  },
                },
                null,
                2
              ),
            },
          ],
        };
      } catch (error: any) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ status: 'error', message: error.message }) }],
          isError: true,
        };
      }
    }
  );

  // Tool: solana_pump_fun_info
  server.tool(
    'solana_pump_fun_info',
    'Get Pump.fun token bonding curve, reserves, and market cap metrics',
    {
      mint: z.string().describe('Pump.fun token mint address'),
    },
    async ({ mint }) => {
      try {
        const token = await defaultPumpRaydiumService.getPumpFunToken(mint);
        if (!token) {
          return {
            content: [{ type: 'text', text: JSON.stringify({ status: 'not_found', message: `No Pump.fun coin found for mint ${mint}` }) }],
            isError: true,
          };
        }

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ status: 'success', data: token }, null, 2),
            },
          ],
        };
      } catch (error: any) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ status: 'error', message: error.message }) }],
          isError: true,
        };
      }
    }
  );

  // Tool: solana_raydium_pools
  server.tool(
    'solana_raydium_pools',
    'Query Raydium liquidity pools and volume for a token',
    {
      mint: z.string().describe('Solana token mint address'),
    },
    async ({ mint }) => {
      try {
        const pools = await defaultPumpRaydiumService.getRaydiumPools(mint);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ status: 'success', poolsCount: pools.length, pools }, null, 2),
            },
          ],
        };
      } catch (error: any) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ status: 'error', message: error.message }) }],
          isError: true,
        };
      }
    }
  );

  // Tool: solana_get_token_info
  server.tool(
    'solana_get_token_info',
    'Query SPL token details, decimals, and supply by mint address or symbol',
    {
      token: z.string().describe('Token mint address or symbol (e.g. USDC, BONK, JUP)'),
    },
    async ({ token }) => {
      try {
        const mint = defaultJupiterService.resolveMint(token);
        const info = await defaultSplTokenService.getTokenInfo(mint);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ status: 'success', tokenInfo: info }, null, 2),
            },
          ],
        };
      } catch (error: any) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ status: 'error', message: error.message }) }],
          isError: true,
        };
      }
    }
  );

  logger.info('Solana tools registered successfully');
}
