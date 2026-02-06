/**
 * Wallet Tools
 *
 * MCP tools for wallet management operations
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts'
import { formatEther, formatUnits, isAddress, getAddress } from 'viem'
import { getPublicClient, getAddressFromPrivateKey } from '../../services/clients.js'
import { getChainId, getNativeSymbol, getExplorerUrl, getSupportedNetworks } from '../../chains.js'
import { mcpToolRes } from '../../../utils/response.js'
import { logger } from '../../../utils/logger.js'

// ERC20 ABI for balance checks
const ERC20_ABI = [
  {
    name: 'balanceOf',
    type: 'function',
    inputs: [{ name: 'account', type: 'address' }],
    outputs: [{ name: 'balance', type: 'uint256' }]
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

export function registerWalletTools(server: McpServer) {
  // Create new wallet
  server.tool(
    'create_wallet',
    'Generate a new blockchain wallet with a random private key. Returns the address and private key. WARNING: Store the private key securely!',
    {},
    async () => {
      try {
        const privateKey = generatePrivateKey()
        const account = privateKeyToAccount(privateKey)

        logger.info(`Created new wallet: ${account.address}`)

        return mcpToolRes.success({
          address: account.address,
          privateKey: privateKey,
          warning: 'IMPORTANT: Save this private key securely! Anyone with access can control this wallet. This key will not be shown again.'
        })
      } catch (error) {
        return mcpToolRes.error(error, 'creating wallet')
      }
    }
  )

  // Get address from private key
  server.tool(
    'get_address',
    'Derive the wallet address from a private key',
    {
      privateKey: z.string().describe('Private key (hex string, with or without 0x prefix)')
    },
    async ({ privateKey }) => {
      try {
        const address = getAddressFromPrivateKey(privateKey)

        return mcpToolRes.success({
          address: address
        })
      } catch (error) {
        return mcpToolRes.error(error, 'getting address from private key')
      }
    }
  )

  // Validate address
  server.tool(
    'validate_address',
    'Check if an address is a valid Ethereum/EVM address and return the checksummed version',
    {
      address: z.string().describe('Address to validate')
    },
    async ({ address }) => {
      try {
        const isValid = isAddress(address)

        if (!isValid) {
          return mcpToolRes.success({
            valid: false,
            message: 'Invalid address format'
          })
        }

        const checksummed = getAddress(address)

        return mcpToolRes.success({
          valid: true,
          address: checksummed,
          checksummed: checksummed !== address.toLowerCase()
        })
      } catch (error) {
        return mcpToolRes.error(error, 'validating address')
      }
    }
  )

  // Get native balance
  server.tool(
    'get_native_balance',
    'Get the native token balance (ETH, BNB, MATIC, etc.) of an address on a specific network',
    {
      address: z.string().describe('Wallet address'),
      network: z.union([z.string(), z.number()]).optional().describe('Network name or chain ID (default: BSC)')
    },
    async ({ address, network }) => {
      try {
        const publicClient = getPublicClient(network)
        const chainId = getChainId(network || 56)

        const balance = await publicClient.getBalance({
          address: address as `0x${string}`
        })

        const symbol = getNativeSymbol(chainId)
        const explorer = getExplorerUrl(chainId)

        return mcpToolRes.success({
          address: address,
          balance: formatEther(balance),
          symbol: symbol,
          balanceWei: balance.toString(),
          network: publicClient.chain?.name,
          chainId: chainId,
          explorer: `${explorer}/address/${address}`
        })
      } catch (error) {
        return mcpToolRes.error(error, 'getting native balance')
      }
    }
  )

  // Get ERC20 token balance
  server.tool(
    'get_token_balance',
    'Get the ERC20 token balance of an address',
    {
      address: z.string().describe('Wallet address'),
      tokenAddress: z.string().describe('ERC20 token contract address'),
      network: z.union([z.string(), z.number()]).optional().describe('Network name or chain ID (default: BSC)')
    },
    async ({ address, tokenAddress, network }) => {
      try {
        const publicClient = getPublicClient(network)
        const chainId = getChainId(network || 56)

        // Get token info and balance in parallel
        const [balance, decimals, symbol] = await Promise.all([
          publicClient.readContract({
            address: tokenAddress as `0x${string}`,
            abi: ERC20_ABI,
            functionName: 'balanceOf',
            args: [address as `0x${string}`]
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

        const explorer = getExplorerUrl(chainId)

        return mcpToolRes.success({
          address: address,
          tokenAddress: tokenAddress,
          balance: formatUnits(balance as bigint, decimals as number),
          symbol: symbol,
          decimals: decimals,
          balanceRaw: (balance as bigint).toString(),
          network: publicClient.chain?.name,
          chainId: chainId,
          explorer: `${explorer}/token/${tokenAddress}?a=${address}`
        })
      } catch (error) {
        return mcpToolRes.error(error, 'getting token balance')
      }
    }
  )

  // List supported networks
  server.tool(
    'list_networks',
    'List all supported blockchain networks',
    {},
    async () => {
      try {
        const networks = getSupportedNetworks()

        return mcpToolRes.success({
          networks: networks,
          defaultNetwork: 'BSC (Chain ID: 56)'
        })
      } catch (error) {
        return mcpToolRes.error(error, 'listing networks')
      }
    }
  )
}
