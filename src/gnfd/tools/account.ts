/**
 * Greenfield Account Tools
 *
 * MCP tools for Greenfield account operations
 * Based on: https://github.com/bnb-chain/bnbchain-mcp
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import { formatEther } from 'viem'
import { getGreenFieldClient, parseNetwork } from '../services/client.js'
import { mcpToolRes } from '../../utils/response.js'
import { logger } from '../../utils/logger.js'

export function registerAccountTools(server: McpServer) {
  // Get account balance
  server.tool(
    'gnfd_get_account_balance',
    'Get the BNB balance for an account on Greenfield',
    {
      address: z.string().describe('Account address to check balance'),
      network: z.string().optional().describe('Network: mainnet or testnet (default: testnet)')
    },
    async ({ address, network }) => {
      try {
        const gnfdNetwork = parseNetwork(network)
        const client = getGreenFieldClient(gnfdNetwork)

        logger.info(`Getting balance for: ${address} on ${gnfdNetwork}`)

        const balance = await client.account.getAccountBalance({
          address,
          denom: 'BNB'
        })

        return mcpToolRes.success({
          address,
          balance: balance.balance?.amount || '0',
          balanceFormatted: formatEther(BigInt(balance.balance?.amount || '0')) + ' BNB',
          denom: balance.balance?.denom || 'BNB',
          network: gnfdNetwork
        })
      } catch (error) {
        return mcpToolRes.error(error, 'getting account balance')
      }
    }
  )

  // Get all storage providers
  server.tool(
    'gnfd_get_all_sps',
    'Get a list of all storage providers in the Greenfield network',
    {
      network: z.string().optional().describe('Network: mainnet or testnet (default: testnet)')
    },
    async ({ network }) => {
      try {
        const gnfdNetwork = parseNetwork(network)
        const client = getGreenFieldClient(gnfdNetwork)

        logger.info(`Getting storage providers on ${gnfdNetwork}`)

        const sps = await client.sp.getStorageProviders()

        return mcpToolRes.success({
          count: sps.length,
          storageProviders: sps.map(sp => ({
            operatorAddress: sp.operatorAddress,
            fundingAddress: sp.fundingAddress,
            sealAddress: sp.sealAddress,
            approvalAddress: sp.approvalAddress,
            gcAddress: sp.gcAddress,
            endpoint: sp.endpoint,
            description: sp.description,
            status: sp.status
          })),
          network: gnfdNetwork
        })
      } catch (error) {
        return mcpToolRes.error(error, 'getting storage providers')
      }
    }
  )

  // Get account info
  server.tool(
    'gnfd_get_account_info',
    'Get detailed account information from Greenfield',
    {
      address: z.string().describe('Account address'),
      network: z.string().optional().describe('Network: mainnet or testnet (default: testnet)')
    },
    async ({ address, network }) => {
      try {
        const gnfdNetwork = parseNetwork(network)
        const client = getGreenFieldClient(gnfdNetwork)

        const account = await client.account.getAccount(address)

        return mcpToolRes.success({
          address,
          accountNumber: account.accountNumber,
          sequence: account.sequence,
          pubKey: account.pubKey,
          network: gnfdNetwork
        })
      } catch (error) {
        return mcpToolRes.error(error, 'getting account info')
      }
    }
  )
}
