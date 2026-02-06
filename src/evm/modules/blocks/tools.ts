/**
 * Block Explorer Tools
 *
 * MCP tools for blockchain exploration
 * Based on: https://github.com/bnb-chain/bnbchain-mcp
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import { formatEther, formatGwei } from 'viem'
import { getPublicClient } from '../../services/clients.js'
import { getChainId, getExplorerUrl, getNativeSymbol, getSupportedNetworks } from '../../chains.js'
import { mcpToolRes } from '../../../utils/response.js'
import { logger } from '../../../utils/logger.js'

export function registerBlocksTools(server: McpServer) {
  // Get block by hash
  server.tool(
    'get_block_by_hash',
    'Get a block by its hash',
    {
      blockHash: z.string().describe('The block hash to look up'),
      network: z.union([z.string(), z.number()]).optional().describe('Network (default: BSC)')
    },
    async ({ blockHash, network }) => {
      try {
        const publicClient = getPublicClient(network)

        const block = await publicClient.getBlock({
          blockHash: blockHash as `0x${string}`
        })

        return mcpToolRes.success({
          number: block.number.toString(),
          hash: block.hash,
          parentHash: block.parentHash,
          timestamp: new Date(Number(block.timestamp) * 1000).toISOString(),
          transactionCount: block.transactions.length,
          gasUsed: block.gasUsed.toString(),
          gasLimit: block.gasLimit.toString(),
          baseFeePerGas: block.baseFeePerGas ? formatGwei(block.baseFeePerGas) + ' Gwei' : null,
          miner: block.miner
        })
      } catch (error) {
        return mcpToolRes.error(error, 'getting block by hash')
      }
    }
  )

  // Get block by number
  server.tool(
    'get_block_by_number',
    'Get a block by its number',
    {
      blockNumber: z.string().describe('The block number to look up'),
      network: z.union([z.string(), z.number()]).optional().describe('Network (default: BSC)')
    },
    async ({ blockNumber, network }) => {
      try {
        const publicClient = getPublicClient(network)

        const block = await publicClient.getBlock({
          blockNumber: BigInt(blockNumber)
        })

        return mcpToolRes.success({
          number: block.number.toString(),
          hash: block.hash,
          parentHash: block.parentHash,
          timestamp: new Date(Number(block.timestamp) * 1000).toISOString(),
          transactionCount: block.transactions.length,
          gasUsed: block.gasUsed.toString(),
          gasLimit: block.gasLimit.toString(),
          baseFeePerGas: block.baseFeePerGas ? formatGwei(block.baseFeePerGas) + ' Gwei' : null,
          miner: block.miner
        })
      } catch (error) {
        return mcpToolRes.error(error, 'getting block by number')
      }
    }
  )

  // Get latest block
  server.tool(
    'get_latest_block',
    'Get the latest block',
    {
      network: z.union([z.string(), z.number()]).optional().describe('Network (default: BSC)')
    },
    async ({ network }) => {
      try {
        const publicClient = getPublicClient(network)
        const chainId = getChainId(network || 56)
        const explorer = getExplorerUrl(chainId)

        const block = await publicClient.getBlock()

        return mcpToolRes.success({
          number: block.number.toString(),
          hash: block.hash,
          timestamp: new Date(Number(block.timestamp) * 1000).toISOString(),
          transactionCount: block.transactions.length,
          gasUsed: block.gasUsed.toString(),
          gasLimit: block.gasLimit.toString(),
          baseFeePerGas: block.baseFeePerGas ? formatGwei(block.baseFeePerGas) + ' Gwei' : null,
          network: publicClient.chain?.name,
          explorer: `${explorer}/block/${block.number}`
        })
      } catch (error) {
        return mcpToolRes.error(error, 'getting latest block')
      }
    }
  )

  // Get transaction details
  server.tool(
    'get_transaction',
    'Get detailed information about a transaction by its hash',
    {
      txHash: z.string().describe('The transaction hash to look up'),
      network: z.union([z.string(), z.number()]).optional().describe('Network (default: BSC)')
    },
    async ({ txHash, network }) => {
      try {
        const publicClient = getPublicClient(network)
        const chainId = getChainId(network || 56)
        const symbol = getNativeSymbol(chainId)
        const explorer = getExplorerUrl(chainId)

        const tx = await publicClient.getTransaction({
          hash: txHash as `0x${string}`
        })

        return mcpToolRes.success({
          hash: tx.hash,
          from: tx.from,
          to: tx.to,
          value: formatEther(tx.value) + ' ' + symbol,
          gasPrice: tx.gasPrice ? formatGwei(tx.gasPrice) + ' Gwei' : null,
          gas: tx.gas.toString(),
          nonce: tx.nonce,
          blockNumber: tx.blockNumber?.toString() || 'Pending',
          blockHash: tx.blockHash || 'Pending',
          transactionIndex: tx.transactionIndex?.toString() || 'Pending',
          input: tx.input.length > 10 ? tx.input.slice(0, 10) + '...' : tx.input,
          explorer: `${explorer}/tx/${tx.hash}`
        })
      } catch (error) {
        return mcpToolRes.error(error, 'getting transaction')
      }
    }
  )

  // Get transaction receipt
  server.tool(
    'get_transaction_receipt',
    'Get the receipt of a confirmed transaction',
    {
      txHash: z.string().describe('The transaction hash'),
      network: z.union([z.string(), z.number()]).optional().describe('Network (default: BSC)')
    },
    async ({ txHash, network }) => {
      try {
        const publicClient = getPublicClient(network)
        const chainId = getChainId(network || 56)
        const symbol = getNativeSymbol(chainId)

        const receipt = await publicClient.getTransactionReceipt({
          hash: txHash as `0x${string}`
        })

        const gasPrice = await publicClient.getTransaction({
          hash: txHash as `0x${string}`
        }).then(tx => tx.gasPrice)

        const gasCost = gasPrice ? receipt.gasUsed * gasPrice : null

        return mcpToolRes.success({
          hash: receipt.transactionHash,
          status: receipt.status === 'success' ? 'Success' : 'Failed',
          blockNumber: receipt.blockNumber.toString(),
          from: receipt.from,
          to: receipt.to,
          gasUsed: receipt.gasUsed.toString(),
          effectiveGasPrice: receipt.effectiveGasPrice ? formatGwei(receipt.effectiveGasPrice) + ' Gwei' : null,
          gasCost: gasCost ? formatEther(gasCost) + ' ' + symbol : null,
          logs: receipt.logs.length
        })
      } catch (error) {
        return mcpToolRes.error(error, 'getting transaction receipt')
      }
    }
  )

  // Estimate gas
  server.tool(
    'estimate_gas',
    'Estimate the gas cost for a transaction',
    {
      from: z.string().optional().describe('Sender address'),
      to: z.string().describe('Recipient address'),
      value: z.string().optional().describe('Amount to send (in ether/BNB)'),
      data: z.string().optional().describe('Transaction data (hex)'),
      network: z.union([z.string(), z.number()]).optional().describe('Network (default: BSC)')
    },
    async ({ from, to, value, data, network }) => {
      try {
        const publicClient = getPublicClient(network)
        const chainId = getChainId(network || 56)
        const symbol = getNativeSymbol(chainId)

        const [gasEstimate, gasPrice] = await Promise.all([
          publicClient.estimateGas({
            account: from as `0x${string}` | undefined,
            to: to as `0x${string}`,
            value: value ? BigInt(Math.floor(parseFloat(value) * 1e18)) : undefined,
            data: data as `0x${string}` | undefined
          }),
          publicClient.getGasPrice()
        ])

        const totalCost = gasEstimate * gasPrice

        return mcpToolRes.success({
          gasEstimate: gasEstimate.toString(),
          gasPrice: formatGwei(gasPrice) + ' Gwei',
          totalCost: formatEther(totalCost) + ' ' + symbol,
          network: publicClient.chain?.name
        })
      } catch (error) {
        return mcpToolRes.error(error, 'estimating gas')
      }
    }
  )

  // Get chain info
  server.tool(
    'get_chain_info',
    'Get information about a specific blockchain network',
    {
      network: z.union([z.string(), z.number()]).optional().describe('Network (default: BSC)')
    },
    async ({ network }) => {
      try {
        const publicClient = getPublicClient(network)
        const chainId = getChainId(network || 56)
        const symbol = getNativeSymbol(chainId)
        const explorer = getExplorerUrl(chainId)

        const [blockNumber, gasPrice] = await Promise.all([
          publicClient.getBlockNumber(),
          publicClient.getGasPrice()
        ])

        return mcpToolRes.success({
          chainId: chainId,
          name: publicClient.chain?.name,
          nativeSymbol: symbol,
          blockNumber: blockNumber.toString(),
          gasPrice: formatGwei(gasPrice) + ' Gwei',
          explorer: explorer
        })
      } catch (error) {
        return mcpToolRes.error(error, 'getting chain info')
      }
    }
  )

  // Get supported networks
  server.tool(
    'get_supported_networks',
    'Get list of all supported blockchain networks',
    {},
    async () => {
      try {
        const networks = getSupportedNetworks()

        return mcpToolRes.success({
          networks,
          defaultNetwork: 'BSC (Chain ID: 56)'
        })
      } catch (error) {
        return mcpToolRes.error(error, 'getting supported networks')
      }
    }
  )
}
