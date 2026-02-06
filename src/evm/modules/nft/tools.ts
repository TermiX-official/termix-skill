/**
 * NFT Tools
 *
 * MCP tools for NFT (ERC721/ERC1155) operations
 * Based on: https://github.com/bnb-chain/bnbchain-mcp
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import { getPublicClient, getWalletClient } from '../../services/clients.js'
import { getChainId, getExplorerUrl } from '../../chains.js'
import { mcpToolRes } from '../../../utils/response.js'
import { logger } from '../../../utils/logger.js'

// ERC721 ABI
const ERC721_ABI = [
  {
    name: 'name',
    type: 'function',
    inputs: [],
    outputs: [{ name: '', type: 'string' }]
  },
  {
    name: 'symbol',
    type: 'function',
    inputs: [],
    outputs: [{ name: '', type: 'string' }]
  },
  {
    name: 'tokenURI',
    type: 'function',
    inputs: [{ name: 'tokenId', type: 'uint256' }],
    outputs: [{ name: '', type: 'string' }]
  },
  {
    name: 'ownerOf',
    type: 'function',
    inputs: [{ name: 'tokenId', type: 'uint256' }],
    outputs: [{ name: '', type: 'address' }]
  },
  {
    name: 'balanceOf',
    type: 'function',
    inputs: [{ name: 'owner', type: 'address' }],
    outputs: [{ name: '', type: 'uint256' }]
  },
  {
    name: 'safeTransferFrom',
    type: 'function',
    inputs: [
      { name: 'from', type: 'address' },
      { name: 'to', type: 'address' },
      { name: 'tokenId', type: 'uint256' }
    ],
    outputs: []
  }
] as const

// ERC1155 ABI
const ERC1155_ABI = [
  {
    name: 'uri',
    type: 'function',
    inputs: [{ name: 'id', type: 'uint256' }],
    outputs: [{ name: '', type: 'string' }]
  },
  {
    name: 'balanceOf',
    type: 'function',
    inputs: [
      { name: 'account', type: 'address' },
      { name: 'id', type: 'uint256' }
    ],
    outputs: [{ name: '', type: 'uint256' }]
  },
  {
    name: 'safeTransferFrom',
    type: 'function',
    inputs: [
      { name: 'from', type: 'address' },
      { name: 'to', type: 'address' },
      { name: 'id', type: 'uint256' },
      { name: 'amount', type: 'uint256' },
      { name: 'data', type: 'bytes' }
    ],
    outputs: []
  }
] as const

export function registerNftTools(server: McpServer) {
  // Get NFT info (ERC721)
  server.tool(
    'get_nft_info',
    'Get detailed information about a specific NFT (ERC721 token), including collection name, symbol, token URI, and current owner',
    {
      tokenAddress: z.string().describe('The contract address of the NFT collection'),
      tokenId: z.string().describe('The ID of the specific NFT token to query'),
      network: z.union([z.string(), z.number()]).optional().describe('Network (default: BSC)')
    },
    async ({ tokenAddress, tokenId, network }) => {
      try {
        const publicClient = getPublicClient(network)
        const chainId = getChainId(network || 56)
        const explorer = getExplorerUrl(chainId)

        const tokenIdBigInt = BigInt(tokenId)

        // Get NFT info
        const [name, symbol, tokenURI, owner] = await Promise.all([
          publicClient.readContract({
            address: tokenAddress as `0x${string}`,
            abi: ERC721_ABI,
            functionName: 'name'
          }).catch(() => 'Unknown'),
          publicClient.readContract({
            address: tokenAddress as `0x${string}`,
            abi: ERC721_ABI,
            functionName: 'symbol'
          }).catch(() => 'Unknown'),
          publicClient.readContract({
            address: tokenAddress as `0x${string}`,
            abi: ERC721_ABI,
            functionName: 'tokenURI',
            args: [tokenIdBigInt]
          }).catch(() => null),
          publicClient.readContract({
            address: tokenAddress as `0x${string}`,
            abi: ERC721_ABI,
            functionName: 'ownerOf',
            args: [tokenIdBigInt]
          }).catch(() => null)
        ])

        return mcpToolRes.success({
          collection: {
            address: tokenAddress,
            name,
            symbol
          },
          token: {
            id: tokenId,
            uri: tokenURI,
            owner
          },
          explorer: `${explorer}/token/${tokenAddress}?a=${tokenId}`
        })
      } catch (error) {
        return mcpToolRes.error(error, 'getting NFT info')
      }
    }
  )

  // Get ERC1155 metadata
  server.tool(
    'get_erc1155_metadata',
    'Get the metadata for an ERC1155 token (multi-token standard)',
    {
      tokenAddress: z.string().describe('The contract address of the ERC1155 collection'),
      tokenId: z.string().describe('The ID of the specific token to query'),
      holderAddress: z.string().optional().describe('Address to check balance for'),
      network: z.union([z.string(), z.number()]).optional().describe('Network (default: BSC)')
    },
    async ({ tokenAddress, tokenId, holderAddress, network }) => {
      try {
        const publicClient = getPublicClient(network)
        const tokenIdBigInt = BigInt(tokenId)

        // Get token URI
        const uri = await publicClient.readContract({
          address: tokenAddress as `0x${string}`,
          abi: ERC1155_ABI,
          functionName: 'uri',
          args: [tokenIdBigInt]
        }).catch(() => null)

        // Get balance if holder address provided
        let balance = null
        if (holderAddress) {
          balance = await publicClient.readContract({
            address: tokenAddress as `0x${string}`,
            abi: ERC1155_ABI,
            functionName: 'balanceOf',
            args: [holderAddress as `0x${string}`, tokenIdBigInt]
          }).catch(() => null)
        }

        return mcpToolRes.success({
          tokenAddress,
          tokenId,
          uri,
          balance: balance?.toString() || null
        })
      } catch (error) {
        return mcpToolRes.error(error, 'getting ERC1155 metadata')
      }
    }
  )

  // Transfer NFT (ERC721)
  server.tool(
    'transfer_nft',
    'Transfer an NFT (ERC721) to another address',
    {
      privateKey: z.string().describe('Private key of the NFT owner'),
      tokenAddress: z.string().describe('Contract address of the NFT collection'),
      tokenId: z.string().describe('The ID of the NFT to transfer'),
      toAddress: z.string().describe('Recipient address'),
      network: z.union([z.string(), z.number()]).optional().describe('Network (default: BSC)')
    },
    async ({ privateKey, tokenAddress, tokenId, toAddress, network }) => {
      try {
        const { client, account } = getWalletClient(privateKey, network)
        const publicClient = getPublicClient(network)
        const chainId = getChainId(network || 56)
        const explorer = getExplorerUrl(chainId)

        const tokenIdBigInt = BigInt(tokenId)

        logger.info(`Transferring NFT #${tokenId} to ${toAddress}`)

        const hash = await client.writeContract({
          address: tokenAddress as `0x${string}`,
          abi: ERC721_ABI,
          functionName: 'safeTransferFrom',
          args: [account.address, toAddress as `0x${string}`, tokenIdBigInt]
        })

        const receipt = await publicClient.waitForTransactionReceipt({ hash })

        return mcpToolRes.success({
          success: true,
          transactionHash: hash,
          from: account.address,
          to: toAddress,
          tokenAddress,
          tokenId,
          status: receipt.status,
          blockNumber: receipt.blockNumber.toString(),
          explorer: `${explorer}/tx/${hash}`
        })
      } catch (error) {
        return mcpToolRes.error(error, 'transferring NFT')
      }
    }
  )

  // Transfer ERC1155
  server.tool(
    'transfer_erc1155',
    'Transfer ERC1155 tokens to another address',
    {
      privateKey: z.string().describe('Private key of the token owner'),
      tokenAddress: z.string().describe('Contract address of the ERC1155 collection'),
      tokenId: z.string().describe('The ID of the token to transfer'),
      amount: z.string().describe('Quantity of tokens to transfer'),
      toAddress: z.string().describe('Recipient address'),
      network: z.union([z.string(), z.number()]).optional().describe('Network (default: BSC)')
    },
    async ({ privateKey, tokenAddress, tokenId, amount, toAddress, network }) => {
      try {
        const { client, account } = getWalletClient(privateKey, network)
        const publicClient = getPublicClient(network)
        const chainId = getChainId(network || 56)
        const explorer = getExplorerUrl(chainId)

        const tokenIdBigInt = BigInt(tokenId)
        const amountBigInt = BigInt(amount)

        logger.info(`Transferring ${amount}x token #${tokenId} to ${toAddress}`)

        const hash = await client.writeContract({
          address: tokenAddress as `0x${string}`,
          abi: ERC1155_ABI,
          functionName: 'safeTransferFrom',
          args: [
            account.address,
            toAddress as `0x${string}`,
            tokenIdBigInt,
            amountBigInt,
            '0x' as `0x${string}`
          ]
        })

        const receipt = await publicClient.waitForTransactionReceipt({ hash })

        return mcpToolRes.success({
          success: true,
          transactionHash: hash,
          from: account.address,
          to: toAddress,
          tokenAddress,
          tokenId,
          amount,
          status: receipt.status,
          blockNumber: receipt.blockNumber.toString(),
          explorer: `${explorer}/tx/${hash}`
        })
      } catch (error) {
        return mcpToolRes.error(error, 'transferring ERC1155')
      }
    }
  )

  // Get NFT balance
  server.tool(
    'get_nft_balance',
    'Get the number of NFTs owned by an address in a collection',
    {
      tokenAddress: z.string().describe('Contract address of the NFT collection'),
      ownerAddress: z.string().describe('Address to check balance for'),
      network: z.union([z.string(), z.number()]).optional().describe('Network (default: BSC)')
    },
    async ({ tokenAddress, ownerAddress, network }) => {
      try {
        const publicClient = getPublicClient(network)

        const balance = await publicClient.readContract({
          address: tokenAddress as `0x${string}`,
          abi: ERC721_ABI,
          functionName: 'balanceOf',
          args: [ownerAddress as `0x${string}`]
        })

        return mcpToolRes.success({
          tokenAddress,
          ownerAddress,
          balance: balance.toString()
        })
      } catch (error) {
        return mcpToolRes.error(error, 'getting NFT balance')
      }
    }
  )
}
