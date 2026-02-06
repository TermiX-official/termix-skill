/**
 * Bridge Tools - OKX Cross-Chain API
 *
 * MCP tools for cross-chain bridge operations using OKX Cross-Chain API
 * Reference: https://web3.okx.com/build/dev-docs/dex-api/
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import { getPublicClient, getWalletClient } from '../../services/clients.js'
import { getChainId, getExplorerUrl } from '../../chains.js'
import { okxRequest, OKX_API, OKX_CHAIN_IDS } from '../../../utils/okx-auth.js'
import { mcpToolRes } from '../../../utils/response.js'
import { logger } from '../../../utils/logger.js'

// OKX Cross-Chain API Response Types
interface OKXBridgeChain {
  chainId: string
  chainName: string
  dexTokenApproveAddress: string
}

interface OKXBridgeToken {
  chainId: string
  tokenContractAddress: string
  tokenSymbol: string
  tokenName: string
  decimals: string
}

interface OKXBridgeInfo {
  bridgeId: string
  bridgeName: string
  bridgeLogo: string
}

interface OKXBridgeQuote {
  fromChainId: string
  toChainId: string
  fromTokenAddress: string
  toTokenAddress: string
  fromTokenAmount: string
  toTokenAmount: string
  bridgeId: string
  bridgeName: string
  estimateTime: string
  estimateGasFee: string
  minimumReceived: string
}

interface OKXBridgeTx {
  fromChainId: string
  toChainId: string
  fromTokenAddress: string
  toTokenAddress: string
  fromTokenAmount: string
  toTokenAmount: string
  tx: {
    from: string
    to: string
    value: string
    data: string
    gasLimit: string
    gasPrice: string
  }
}

export function registerBridgeTools(server: McpServer) {
  // Get supported chains for cross-chain
  server.tool(
    'get_bridge_chains',
    'Get list of chains supported by OKX Cross-Chain Bridge',
    {},
    async () => {
      try {
        const chains = await okxRequest<OKXBridgeChain[]>(
          'GET',
          OKX_API.BRIDGE_BASE,
          OKX_API.BRIDGE_SUPPORTED_CHAINS,
          {}
        )

        return mcpToolRes.success({
          chains: chains.map(c => ({
            chainId: c.chainId,
            name: c.chainName,
            approveAddress: c.dexTokenApproveAddress
          })),
          documentation: 'https://web3.okx.com/build/dev-docs/dex-api/'
        })
      } catch (error) {
        return mcpToolRes.error(error, 'getting supported bridge chains')
      }
    }
  )

  // Get supported tokens for cross-chain
  server.tool(
    'get_bridge_tokens',
    'Get list of tokens supported for cross-chain bridging on a specific chain',
    {
      chainId: z.union([z.string(), z.number()]).describe('Chain ID')
    },
    async ({ chainId }) => {
      try {
        const chainIdStr = typeof chainId === 'number' ? chainId.toString() : chainId

        const tokens = await okxRequest<OKXBridgeToken[]>(
          'GET',
          OKX_API.BRIDGE_BASE,
          OKX_API.BRIDGE_SUPPORTED_TOKENS,
          {
            chainId: chainIdStr
          }
        )

        // Return first 50 tokens
        const tokenList = tokens.slice(0, 50).map(t => ({
          address: t.tokenContractAddress,
          symbol: t.tokenSymbol,
          name: t.tokenName,
          decimals: t.decimals
        }))

        return mcpToolRes.success({
          chainId: chainIdStr,
          tokenCount: tokens.length,
          tokens: tokenList,
          note: 'Showing first 50 tokens.'
        })
      } catch (error) {
        return mcpToolRes.error(error, 'getting bridge tokens')
      }
    }
  )

  // Get supported bridges
  server.tool(
    'get_supported_bridges',
    'Get list of bridge protocols supported by OKX Cross-Chain API',
    {},
    async () => {
      try {
        const bridges = await okxRequest<OKXBridgeInfo[]>(
          'GET',
          OKX_API.BRIDGE_BASE,
          OKX_API.BRIDGE_SUPPORTED_BRIDGES,
          {}
        )

        return mcpToolRes.success({
          bridges: bridges.map(b => ({
            id: b.bridgeId,
            name: b.bridgeName,
            logo: b.bridgeLogo
          }))
        })
      } catch (error) {
        return mcpToolRes.error(error, 'getting supported bridges')
      }
    }
  )

  // Get bridge quote
  server.tool(
    'get_bridge_quote',
    'Get a quote for cross-chain bridging using OKX Cross-Chain API. Returns the best route across multiple bridges.',
    {
      fromChainId: z.union([z.string(), z.number()]).describe('Source chain ID'),
      toChainId: z.union([z.string(), z.number()]).describe('Destination chain ID'),
      fromTokenAddress: z.string().describe('Source token address'),
      toTokenAddress: z.string().describe('Destination token address'),
      amount: z.string().describe('Amount to bridge (in smallest unit)'),
      slippage: z.string().optional().describe('Slippage tolerance in percent (default: 0.5)')
    },
    async ({ fromChainId, toChainId, fromTokenAddress, toTokenAddress, amount, slippage = '0.5' }) => {
      try {
        const fromChainStr = typeof fromChainId === 'number' ? fromChainId.toString() : fromChainId
        const toChainStr = typeof toChainId === 'number' ? toChainId.toString() : toChainId

        logger.info(`Getting OKX bridge quote: ${fromChainStr} -> ${toChainStr}`)

        const quote = await okxRequest<OKXBridgeQuote[]>(
          'GET',
          OKX_API.BRIDGE_BASE,
          OKX_API.BRIDGE_QUOTE,
          {
            fromChainId: fromChainStr,
            toChainId: toChainStr,
            fromTokenAddress,
            toTokenAddress,
            amount,
            slippage
          }
        )

        if (!quote || quote.length === 0) {
          throw new Error('No bridge route found for this token pair')
        }

        // Return the best quote (first one)
        const bestQuote = quote[0]

        return mcpToolRes.success({
          route: {
            fromChain: bestQuote.fromChainId,
            toChain: bestQuote.toChainId,
            bridge: bestQuote.bridgeName
          },
          fromAmount: bestQuote.fromTokenAmount,
          toAmount: bestQuote.toTokenAmount,
          minimumReceived: bestQuote.minimumReceived,
          estimatedTime: bestQuote.estimateTime,
          estimatedGasFee: bestQuote.estimateGasFee,
          bridgeId: bestQuote.bridgeId,
          allRoutes: quote.map(q => ({
            bridge: q.bridgeName,
            toAmount: q.toTokenAmount,
            time: q.estimateTime
          }))
        })
      } catch (error) {
        return mcpToolRes.error(error, 'getting bridge quote from OKX')
      }
    }
  )

  // Execute bridge
  server.tool(
    'execute_bridge',
    'Execute a cross-chain bridge transfer using OKX Cross-Chain API',
    {
      privateKey: z.string().describe('Wallet private key'),
      fromChainId: z.union([z.string(), z.number()]).describe('Source chain ID'),
      toChainId: z.union([z.string(), z.number()]).describe('Destination chain ID'),
      fromTokenAddress: z.string().describe('Source token address'),
      toTokenAddress: z.string().describe('Destination token address'),
      amount: z.string().describe('Amount to bridge (in smallest unit)'),
      receiveAddress: z.string().optional().describe('Recipient address on destination chain (default: sender address)'),
      slippage: z.string().optional().describe('Slippage tolerance in percent (default: 0.5)')
    },
    async ({ privateKey, fromChainId, toChainId, fromTokenAddress, toTokenAddress, amount, receiveAddress, slippage = '0.5' }) => {
      try {
        const fromChainNum = typeof fromChainId === 'string' ? parseInt(fromChainId) : fromChainId
        const fromChainStr = fromChainNum.toString()
        const toChainStr = typeof toChainId === 'number' ? toChainId.toString() : toChainId

        const { client, account } = getWalletClient(privateKey, fromChainNum)
        const publicClient = getPublicClient(fromChainNum)
        const explorer = getExplorerUrl(fromChainNum)

        const recipient = receiveAddress || account.address

        logger.info(`Executing OKX bridge: ${fromChainStr} -> ${toChainStr}`)

        // Get bridge transaction data from OKX
        const bridgeData = await okxRequest<OKXBridgeTx>(
          'GET',
          OKX_API.BRIDGE_BASE,
          OKX_API.BRIDGE_BUILD_TX,
          {
            fromChainId: fromChainStr,
            toChainId: toChainStr,
            fromTokenAddress,
            toTokenAddress,
            amount,
            slippage,
            userWalletAddress: account.address,
            receiveAddress: recipient
          }
        )

        // Execute the transaction
        const hash = await client.sendTransaction({
          to: bridgeData.tx.to as `0x${string}`,
          data: bridgeData.tx.data as `0x${string}`,
          value: BigInt(bridgeData.tx.value || '0'),
          gas: BigInt(bridgeData.tx.gasLimit)
        })

        // Wait for confirmation on source chain
        const receipt = await publicClient.waitForTransactionReceipt({ hash })

        return mcpToolRes.success({
          success: true,
          transactionHash: hash,
          fromChain: fromChainStr,
          toChain: toChainStr,
          fromAmount: bridgeData.fromTokenAmount,
          toAmount: bridgeData.toTokenAmount,
          recipient: recipient,
          status: receipt.status,
          blockNumber: receipt.blockNumber.toString(),
          gasUsed: receipt.gasUsed.toString(),
          explorer: `${explorer}/tx/${hash}`,
          note: 'Transaction confirmed on source chain. Please wait for bridge to complete on destination chain.'
        })
      } catch (error) {
        return mcpToolRes.error(error, 'executing bridge via OKX')
      }
    }
  )
}
