/**
 * Contract Tools
 *
 * MCP tools for smart contract interactions
 * Based on: https://github.com/bnb-chain/bnbchain-mcp
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import { getPublicClient, getWalletClient } from '../../services/clients.js'
import { getChainId, getExplorerUrl } from '../../chains.js'
import { mcpToolRes } from '../../../utils/response.js'
import { logger } from '../../../utils/logger.js'

export function registerContractsTools(server: McpServer) {
  // Check if address is a contract
  server.tool(
    'is_contract',
    'Check if an address is a smart contract or an externally owned account (EOA)',
    {
      address: z.string().describe('The wallet or contract address to check'),
      network: z.union([z.string(), z.number()]).optional().describe('Network (default: BSC)')
    },
    async ({ address, network }) => {
      try {
        const publicClient = getPublicClient(network)

        const bytecode = await publicClient.getBytecode({
          address: address as `0x${string}`
        })

        const isContract = bytecode && bytecode !== '0x' && bytecode.length > 2

        return mcpToolRes.success({
          address,
          isContract,
          type: isContract ? 'Smart Contract' : 'Externally Owned Account (EOA)',
          bytecodeLength: bytecode ? bytecode.length : 0
        })
      } catch (error) {
        return mcpToolRes.error(error, 'checking address type')
      }
    }
  )

  // Read contract
  server.tool(
    'read_contract',
    'Read data from a smart contract by calling a view/pure function',
    {
      contractAddress: z.string().describe('The address of the smart contract'),
      abi: z.array(z.any()).describe('The ABI of the function as a JSON array'),
      functionName: z.string().describe('The name of the function to call'),
      args: z.array(z.any()).optional().describe('Arguments to pass to the function'),
      network: z.union([z.string(), z.number()]).optional().describe('Network (default: BSC)')
    },
    async ({ contractAddress, abi, functionName, args, network }) => {
      try {
        const publicClient = getPublicClient(network)

        logger.info(`Reading contract ${contractAddress}.${functionName}`)

        const result = await publicClient.readContract({
          address: contractAddress as `0x${string}`,
          abi,
          functionName,
          args: args || []
        })

        // Convert BigInt to string for JSON serialization
        const serializedResult = JSON.parse(
          JSON.stringify(result, (_, v) => (typeof v === 'bigint' ? v.toString() : v))
        )

        return mcpToolRes.success({
          contractAddress,
          functionName,
          result: serializedResult
        })
      } catch (error) {
        return mcpToolRes.error(error, 'reading contract')
      }
    }
  )

  // Write contract
  server.tool(
    'write_contract',
    'Write data to a smart contract by calling a state-changing function',
    {
      privateKey: z.string().describe('Private key of the sending account'),
      contractAddress: z.string().describe('The address of the smart contract'),
      abi: z.array(z.any()).describe('The ABI of the function as a JSON array'),
      functionName: z.string().describe('The name of the function to call'),
      args: z.array(z.any()).optional().describe('Arguments to pass to the function'),
      value: z.string().optional().describe('ETH/BNB value to send (in wei)'),
      network: z.union([z.string(), z.number()]).optional().describe('Network (default: BSC)')
    },
    async ({ privateKey, contractAddress, abi, functionName, args, value, network }) => {
      try {
        const { client, account } = getWalletClient(privateKey, network)
        const publicClient = getPublicClient(network)
        const chainId = getChainId(network || 56)
        const explorer = getExplorerUrl(chainId)

        logger.info(`Writing to contract ${contractAddress}.${functionName}`)

        const hash = await client.writeContract({
          address: contractAddress as `0x${string}`,
          abi,
          functionName,
          args: args || [],
          value: value ? BigInt(value) : undefined
        })

        const receipt = await publicClient.waitForTransactionReceipt({ hash })

        return mcpToolRes.success({
          success: true,
          transactionHash: hash,
          from: account.address,
          contractAddress,
          functionName,
          status: receipt.status,
          blockNumber: receipt.blockNumber.toString(),
          gasUsed: receipt.gasUsed.toString(),
          explorer: `${explorer}/tx/${hash}`
        })
      } catch (error) {
        return mcpToolRes.error(error, 'writing to contract')
      }
    }
  )

  // Simulate contract call
  server.tool(
    'simulate_contract',
    'Simulate a contract call without executing it (useful for testing)',
    {
      contractAddress: z.string().describe('The address of the smart contract'),
      abi: z.array(z.any()).describe('The ABI of the function as a JSON array'),
      functionName: z.string().describe('The name of the function to call'),
      args: z.array(z.any()).optional().describe('Arguments to pass to the function'),
      account: z.string().optional().describe('Account address to simulate from'),
      value: z.string().optional().describe('ETH/BNB value to send (in wei)'),
      network: z.union([z.string(), z.number()]).optional().describe('Network (default: BSC)')
    },
    async ({ contractAddress, abi, functionName, args, account, value, network }) => {
      try {
        const publicClient = getPublicClient(network)

        logger.info(`Simulating contract ${contractAddress}.${functionName}`)

        const { result } = await publicClient.simulateContract({
          address: contractAddress as `0x${string}`,
          abi,
          functionName,
          args: args || [],
          account: account as `0x${string}` | undefined,
          value: value ? BigInt(value) : undefined
        })

        // Convert BigInt to string
        const serializedResult = JSON.parse(
          JSON.stringify(result, (_, v) => (typeof v === 'bigint' ? v.toString() : v))
        )

        return mcpToolRes.success({
          success: true,
          contractAddress,
          functionName,
          simulationResult: serializedResult,
          note: 'This is a simulation. No transaction was sent.'
        })
      } catch (error) {
        return mcpToolRes.error(error, 'simulating contract call')
      }
    }
  )
}
