/**
 * Swap Tools - OKX DEX Aggregator
 *
 * MCP tools for DEX swap operations using OKX DEX API
 * Reference: https://web3.okx.com/build/dev-docs/wallet-api/dex-swap
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import { parseUnits, formatUnits } from 'viem'
import { getPublicClient, getWalletClient } from '../../services/clients.js'
import { getChainId, getExplorerUrl } from '../../chains.js'
import { okxRequest, OKX_API, OKX_CHAIN_IDS } from '../../../utils/okx-auth.js'
import { mcpToolRes } from '../../../utils/response.js'
import { logger } from '../../../utils/logger.js'

// OKX API Response Types
interface OKXQuoteResponse {
  routerResult: {
    fromTokenAmount: string
    toTokenAmount: string
    tradeFee: string
    estimateGasFee: string
    priceImpactPercentage: string
  }
  dexRouterList: Array<{
    router: string
    routerPercent: string
  }>
}

interface OKXSwapResponse {
  routerResult: {
    fromTokenAmount: string
    toTokenAmount: string
  }
  tx: {
    from: string
    to: string
    value: string
    data: string
    gasLimit: string
    gasPrice: string
  }
}

interface OKXTokenInfo {
  tokenContractAddress: string
  tokenSymbol: string
  tokenName: string
  decimals: string
}

export function registerSwapTools(server: McpServer) {
  // Get swap quote from OKX DEX
  server.tool(
    'get_swap_quote',
    'Get a price quote for swapping tokens using OKX DEX Aggregator. Returns the best route across multiple DEXs.',
    {
      chainId: z.union([z.string(), z.number()]).describe('Chain ID (e.g., 1 for Ethereum, 56 for BSC)'),
      fromTokenAddress: z.string().describe('Input token address (use 0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE for native token)'),
      toTokenAddress: z.string().describe('Output token address'),
      amount: z.string().describe('Amount of input token (in smallest unit, e.g., wei)'),
      slippage: z.string().optional().describe('Slippage tolerance in percent (default: 0.5)')
    },
    async ({ chainId, fromTokenAddress, toTokenAddress, amount, slippage = '0.5' }) => {
      try {
        const chainIdNum = typeof chainId === 'string' ? parseInt(chainId) : chainId
        const okxChainId = OKX_CHAIN_IDS[chainIdNum]

        if (!okxChainId) {
          throw new Error(`Chain ${chainId} not supported by OKX DEX`)
        }

        logger.info(`Getting OKX swap quote: ${amount} on chain ${chainId}`)

        const quote = await okxRequest<OKXQuoteResponse>(
          'GET',
          OKX_API.SWAP_BASE,
          OKX_API.SWAP_QUOTE,
          {
            chainIndex: okxChainId,
            fromTokenAddress,
            toTokenAddress,
            amount,
            slippagePercent: slippage
          }
        )

        return mcpToolRes.success({
          fromTokenAmount: quote.routerResult.fromTokenAmount,
          toTokenAmount: quote.routerResult.toTokenAmount,
          tradeFee: quote.routerResult.tradeFee,
          estimateGasFee: quote.routerResult.estimateGasFee,
          priceImpact: quote.routerResult.priceImpactPercentage + '%',
          routes: quote.dexRouterList.map(r => ({
            dex: r.router,
            percent: r.routerPercent + '%'
          })),
          slippage: slippage + '%',
          chainId: chainIdNum
        })
      } catch (error) {
        return mcpToolRes.error(error, 'getting swap quote from OKX')
      }
    }
  )

  // Execute swap via OKX DEX
  server.tool(
    'execute_swap',
    'Execute a token swap using OKX DEX Aggregator. Finds the best route and executes the trade.',
    {
      privateKey: z.string().describe('Wallet private key'),
      chainId: z.union([z.string(), z.number()]).describe('Chain ID'),
      fromTokenAddress: z.string().describe('Input token address (use 0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE for native token)'),
      toTokenAddress: z.string().describe('Output token address'),
      amount: z.string().describe('Amount of input token (in smallest unit)'),
      slippage: z.string().optional().describe('Slippage tolerance in percent (default: 0.5)')
    },
    async ({ privateKey, chainId, fromTokenAddress, toTokenAddress, amount, slippage = '0.5' }) => {
      try {
        const chainIdNum = typeof chainId === 'string' ? parseInt(chainId) : chainId
        const okxChainId = OKX_CHAIN_IDS[chainIdNum]

        if (!okxChainId) {
          throw new Error(`Chain ${chainId} not supported by OKX DEX`)
        }

        const { client, account } = getWalletClient(privateKey, chainIdNum)
        const publicClient = getPublicClient(chainIdNum)
        const explorer = getExplorerUrl(chainIdNum)

        logger.info(`Executing OKX swap: ${amount} on chain ${chainId}`)

        // Get swap transaction data from OKX
        const swapData = await okxRequest<OKXSwapResponse>(
          'GET',
          OKX_API.SWAP_BASE,
          OKX_API.SWAP_EXECUTE,
          {
            chainIndex: okxChainId,
            fromTokenAddress,
            toTokenAddress,
            amount,
            slippagePercent: slippage,
            userWalletAddress: account.address,
            swapMode: 'exactIn'
          }
        )

        // Execute the transaction
        const hash = await client.sendTransaction({
          to: swapData.tx.to as `0x${string}`,
          data: swapData.tx.data as `0x${string}`,
          value: BigInt(swapData.tx.value || '0'),
          gas: BigInt(swapData.tx.gasLimit)
        })

        // Wait for confirmation
        const receipt = await publicClient.waitForTransactionReceipt({ hash })

        return mcpToolRes.success({
          success: true,
          transactionHash: hash,
          fromAmount: swapData.routerResult.fromTokenAmount,
          toAmount: swapData.routerResult.toTokenAmount,
          status: receipt.status,
          blockNumber: receipt.blockNumber.toString(),
          gasUsed: receipt.gasUsed.toString(),
          explorer: `${explorer}/tx/${hash}`
        })
      } catch (error) {
        return mcpToolRes.error(error, 'executing swap via OKX')
      }
    }
  )

  // Get supported tokens
  server.tool(
    'get_swap_tokens',
    'Get list of tokens supported by OKX DEX on a specific chain',
    {
      chainId: z.union([z.string(), z.number()]).describe('Chain ID')
    },
    async ({ chainId }) => {
      try {
        const chainIdNum = typeof chainId === 'string' ? parseInt(chainId) : chainId
        const okxChainId = OKX_CHAIN_IDS[chainIdNum]

        if (!okxChainId) {
          throw new Error(`Chain ${chainId} not supported by OKX DEX`)
        }

        const tokens = await okxRequest<OKXTokenInfo[]>(
          'GET',
          OKX_API.SWAP_BASE,
          OKX_API.SWAP_TOKENS,
          {
            chainIndex: okxChainId
          }
        )

        // Return first 50 tokens to avoid huge response
        const tokenList = tokens.slice(0, 50).map(t => ({
          address: t.tokenContractAddress,
          symbol: t.tokenSymbol,
          name: t.tokenName,
          decimals: t.decimals
        }))

        return mcpToolRes.success({
          chainId: chainIdNum,
          tokenCount: tokens.length,
          tokens: tokenList,
          note: 'Showing first 50 tokens. Use token address directly for other tokens.'
        })
      } catch (error) {
        return mcpToolRes.error(error, 'getting supported tokens')
      }
    }
  )

  // List supported chains
  server.tool(
    'list_swap_chains',
    'List all chains supported by OKX DEX Aggregator',
    {},
    async () => {
      try {
        const chains = Object.entries(OKX_CHAIN_IDS).map(([evmChainId, okxChainId]) => ({
          chainId: parseInt(evmChainId),
          okxChainId
        }))

        return mcpToolRes.success({
          supportedChains: chains,
          nativeTokenAddress: '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE',
          documentation: 'https://web3.okx.com/build/dev-docs/wallet-api/dex-swap'
        })
      } catch (error) {
        return mcpToolRes.error(error, 'listing supported chains')
      }
    }
  )
}
