/**
 * Token Tools
 *
 * MCP tools for token transfer operations
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import { parseEther, parseUnits, formatEther, formatUnits } from 'viem'
import { getPublicClient, getWalletClient } from '../../services/clients.js'
import { getChainId, getNativeSymbol, getExplorerUrl } from '../../chains.js'
import { mcpToolRes } from '../../../utils/response.js'
import { logger } from '../../../utils/logger.js'

// ERC20 ABI
const ERC20_ABI = [
  {
    name: 'transfer',
    type: 'function',
    inputs: [
      { name: 'to', type: 'address' },
      { name: 'amount', type: 'uint256' }
    ],
    outputs: [{ name: '', type: 'bool' }]
  },
  {
    name: 'approve',
    type: 'function',
    inputs: [
      { name: 'spender', type: 'address' },
      { name: 'amount', type: 'uint256' }
    ],
    outputs: [{ name: '', type: 'bool' }]
  },
  {
    name: 'allowance',
    type: 'function',
    inputs: [
      { name: 'owner', type: 'address' },
      { name: 'spender', type: 'address' }
    ],
    outputs: [{ name: '', type: 'uint256' }]
  },
  {
    name: 'decimals',
    type: 'function',
    inputs: [],
    outputs: [{ name: '', type: 'uint8' }]
  },
  {
    name: 'symbol',
    type: 'function',
    inputs: [],
    outputs: [{ name: '', type: 'string' }]
  }
] as const

export function registerTokensTools(server: McpServer) {
  // Transfer native token
  server.tool(
    'transfer_native',
    'Transfer native tokens (ETH, BNB, MATIC, etc.) to another address',
    {
      privateKey: z.string().describe('Sender private key'),
      to: z.string().describe('Recipient address'),
      amount: z.string().describe('Amount to send (in ETH/BNB/etc, e.g., "0.1")'),
      network: z.union([z.string(), z.number()]).optional().describe('Network name or chain ID (default: BSC)')
    },
    async ({ privateKey, to, amount, network }) => {
      try {
        const { client, account } = getWalletClient(privateKey, network)
        const publicClient = getPublicClient(network)
        const chainId = getChainId(network || 56)
        const symbol = getNativeSymbol(chainId)
        const explorer = getExplorerUrl(chainId)

        logger.info(`Transferring ${amount} ${symbol} to ${to}`)

        // Send transaction
        const hash = await client.sendTransaction({
          to: to as `0x${string}`,
          value: parseEther(amount)
        })

        // Wait for receipt
        const receipt = await publicClient.waitForTransactionReceipt({ hash })

        return mcpToolRes.success({
          success: true,
          transactionHash: hash,
          from: account.address,
          to: to,
          amount: amount,
          symbol: symbol,
          status: receipt.status,
          blockNumber: receipt.blockNumber.toString(),
          gasUsed: receipt.gasUsed.toString(),
          explorer: `${explorer}/tx/${hash}`
        })
      } catch (error) {
        return mcpToolRes.error(error, 'transferring native token')
      }
    }
  )

  // Transfer ERC20 token
  server.tool(
    'transfer_token',
    'Transfer ERC20 tokens to another address',
    {
      privateKey: z.string().describe('Sender private key'),
      tokenAddress: z.string().describe('ERC20 token contract address'),
      to: z.string().describe('Recipient address'),
      amount: z.string().describe('Amount to send (in token units, e.g., "100")'),
      network: z.union([z.string(), z.number()]).optional().describe('Network name or chain ID (default: BSC)')
    },
    async ({ privateKey, tokenAddress, to, amount, network }) => {
      try {
        const { client, account } = getWalletClient(privateKey, network)
        const publicClient = getPublicClient(network)
        const chainId = getChainId(network || 56)
        const explorer = getExplorerUrl(chainId)

        // Get token info
        const [decimals, symbol] = await Promise.all([
          publicClient.readContract({
            address: tokenAddress as `0x${string}`,
            abi: ERC20_ABI,
            functionName: 'decimals'
          }),
          publicClient.readContract({
            address: tokenAddress as `0x${string}`,
            abi: ERC20_ABI,
            functionName: 'symbol'
          })
        ])

        logger.info(`Transferring ${amount} ${symbol} to ${to}`)

        // Send transaction
        const hash = await client.writeContract({
          address: tokenAddress as `0x${string}`,
          abi: ERC20_ABI,
          functionName: 'transfer',
          args: [to as `0x${string}`, parseUnits(amount, decimals as number)]
        })

        // Wait for receipt
        const receipt = await publicClient.waitForTransactionReceipt({ hash })

        return mcpToolRes.success({
          success: true,
          transactionHash: hash,
          from: account.address,
          to: to,
          tokenAddress: tokenAddress,
          amount: amount,
          symbol: symbol,
          status: receipt.status,
          blockNumber: receipt.blockNumber.toString(),
          gasUsed: receipt.gasUsed.toString(),
          explorer: `${explorer}/tx/${hash}`
        })
      } catch (error) {
        return mcpToolRes.error(error, 'transferring token')
      }
    }
  )

  // Approve token spending
  server.tool(
    'approve_token',
    'Approve a spender to use your ERC20 tokens (required before swaps/bridges)',
    {
      privateKey: z.string().describe('Token owner private key'),
      tokenAddress: z.string().describe('ERC20 token contract address'),
      spender: z.string().describe('Spender address (DEX router, bridge contract, etc.)'),
      amount: z.string().optional().describe('Amount to approve (default: unlimited)'),
      network: z.union([z.string(), z.number()]).optional().describe('Network name or chain ID (default: BSC)')
    },
    async ({ privateKey, tokenAddress, spender, amount, network }) => {
      try {
        const { client, account } = getWalletClient(privateKey, network)
        const publicClient = getPublicClient(network)
        const chainId = getChainId(network || 56)
        const explorer = getExplorerUrl(chainId)

        // Get token info
        const [decimals, symbol] = await Promise.all([
          publicClient.readContract({
            address: tokenAddress as `0x${string}`,
            abi: ERC20_ABI,
            functionName: 'decimals'
          }),
          publicClient.readContract({
            address: tokenAddress as `0x${string}`,
            abi: ERC20_ABI,
            functionName: 'symbol'
          })
        ])

        // Calculate approval amount (unlimited if not specified)
        const approvalAmount = amount
          ? parseUnits(amount, decimals as number)
          : BigInt('0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff')

        logger.info(`Approving ${spender} to spend ${amount || 'unlimited'} ${symbol}`)

        // Send approval transaction
        const hash = await client.writeContract({
          address: tokenAddress as `0x${string}`,
          abi: ERC20_ABI,
          functionName: 'approve',
          args: [spender as `0x${string}`, approvalAmount]
        })

        // Wait for receipt
        const receipt = await publicClient.waitForTransactionReceipt({ hash })

        return mcpToolRes.success({
          success: true,
          transactionHash: hash,
          owner: account.address,
          spender: spender,
          tokenAddress: tokenAddress,
          amount: amount || 'unlimited',
          symbol: symbol,
          status: receipt.status,
          blockNumber: receipt.blockNumber.toString(),
          explorer: `${explorer}/tx/${hash}`
        })
      } catch (error) {
        return mcpToolRes.error(error, 'approving token')
      }
    }
  )

  // Check token allowance
  server.tool(
    'check_allowance',
    'Check how much of your ERC20 tokens a spender is allowed to use',
    {
      tokenAddress: z.string().describe('ERC20 token contract address'),
      owner: z.string().describe('Token owner address'),
      spender: z.string().describe('Spender address'),
      network: z.union([z.string(), z.number()]).optional().describe('Network name or chain ID (default: BSC)')
    },
    async ({ tokenAddress, owner, spender, network }) => {
      try {
        const publicClient = getPublicClient(network)

        // Get token info and allowance
        const [allowance, decimals, symbol] = await Promise.all([
          publicClient.readContract({
            address: tokenAddress as `0x${string}`,
            abi: ERC20_ABI,
            functionName: 'allowance',
            args: [owner as `0x${string}`, spender as `0x${string}`]
          }),
          publicClient.readContract({
            address: tokenAddress as `0x${string}`,
            abi: ERC20_ABI,
            functionName: 'decimals'
          }),
          publicClient.readContract({
            address: tokenAddress as `0x${string}`,
            abi: ERC20_ABI,
            functionName: 'symbol'
          })
        ])

        const formattedAllowance = formatUnits(allowance as bigint, decimals as number)
        const isUnlimited = (allowance as bigint) > BigInt('0x' + 'f'.repeat(60))

        return mcpToolRes.success({
          owner: owner,
          spender: spender,
          tokenAddress: tokenAddress,
          symbol: symbol,
          allowance: isUnlimited ? 'unlimited' : formattedAllowance,
          allowanceRaw: (allowance as bigint).toString()
        })
      } catch (error) {
        return mcpToolRes.error(error, 'checking allowance')
      }
    }
  )

  // Estimate gas for transfer
  server.tool(
    'estimate_transfer_gas',
    'Estimate gas cost for a native token transfer',
    {
      from: z.string().describe('Sender address'),
      to: z.string().describe('Recipient address'),
      amount: z.string().describe('Amount to send'),
      network: z.union([z.string(), z.number()]).optional().describe('Network name or chain ID (default: BSC)')
    },
    async ({ from, to, amount, network }) => {
      try {
        const publicClient = getPublicClient(network)
        const chainId = getChainId(network || 56)
        const symbol = getNativeSymbol(chainId)

        // Get gas estimate and price
        const [gasEstimate, gasPrice] = await Promise.all([
          publicClient.estimateGas({
            account: from as `0x${string}`,
            to: to as `0x${string}`,
            value: parseEther(amount)
          }),
          publicClient.getGasPrice()
        ])

        const gasCost = gasEstimate * gasPrice

        return mcpToolRes.success({
          gasEstimate: gasEstimate.toString(),
          gasPrice: formatEther(gasPrice) + ' ' + symbol,
          gasCost: formatEther(gasCost) + ' ' + symbol,
          network: publicClient.chain?.name
        })
      } catch (error) {
        return mcpToolRes.error(error, 'estimating gas')
      }
    }
  )
}
