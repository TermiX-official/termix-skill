/**
 * Greenfield Payment Tools
 *
 * MCP tools for Greenfield payment account operations
 * Based on: https://github.com/bnb-chain/bnbchain-mcp
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import { parseEther, formatEther } from 'viem'
import { getGreenFieldClient, parseNetwork } from '../services/client.js'
import { mcpToolRes } from '../../utils/response.js'
import { logger } from '../../utils/logger.js'

export function registerPaymentTools(server: McpServer) {
  // Get payment accounts
  server.tool(
    'gnfd_get_payment_accounts',
    'Get the payment accounts for a given address',
    {
      address: z.string().describe('Owner address'),
      network: z.string().optional().describe('Network: mainnet or testnet (default: testnet)')
    },
    async ({ address, network }) => {
      try {
        const gnfdNetwork = parseNetwork(network)
        const client = getGreenFieldClient(gnfdNetwork)

        logger.info(`Getting payment accounts for: ${address}`)

        const paymentAccounts = await client.payment.getPaymentAccountsByOwner({
          owner: address
        })

        return mcpToolRes.success({
          owner: address,
          paymentAccounts: paymentAccounts.paymentAccounts || [],
          count: paymentAccounts.paymentAccounts?.length || 0,
          network: gnfdNetwork
        })
      } catch (error) {
        return mcpToolRes.error(error, 'getting payment accounts')
      }
    }
  )

  // Create payment account
  server.tool(
    'gnfd_create_payment_account',
    'Create a new payment account for storage fees',
    {
      privateKey: z.string().describe('Private key for signing'),
      network: z.string().optional().describe('Network: mainnet or testnet (default: testnet)')
    },
    async ({ privateKey, network }) => {
      try {
        const gnfdNetwork = parseNetwork(network)
        const client = getGreenFieldClient(gnfdNetwork)

        logger.info(`Creating payment account on ${gnfdNetwork}`)

        const createTx = await client.payment.createPaymentAccount({
          creator: '' // Derived from private key
        })

        const simulateInfo = await createTx.simulate({
          denom: 'BNB'
        })

        const txResponse = await createTx.broadcast({
          denom: 'BNB',
          gasLimit: Number(simulateInfo.gasLimit),
          gasPrice: simulateInfo.gasPrice,
          payer: '',
          granter: '',
          privateKey
        })

        return mcpToolRes.success({
          success: true,
          transactionHash: txResponse.transactionHash,
          network: gnfdNetwork,
          note: 'Payment account created. Use gnfd_get_payment_accounts to see your accounts.'
        })
      } catch (error) {
        return mcpToolRes.error(error, 'creating payment account')
      }
    }
  )

  // Deposit to payment account
  server.tool(
    'gnfd_deposit_to_payment',
    'Deposit BNB into a payment account for storage fees',
    {
      privateKey: z.string().describe('Private key for signing'),
      to: z.string().describe('Payment account address to deposit to'),
      amount: z.string().describe('Amount to deposit in BNB (e.g., "0.1")'),
      network: z.string().optional().describe('Network: mainnet or testnet (default: testnet)')
    },
    async ({ privateKey, to, amount, network }) => {
      try {
        const gnfdNetwork = parseNetwork(network)
        const client = getGreenFieldClient(gnfdNetwork)

        logger.info(`Depositing ${amount} BNB to payment account: ${to}`)

        const amountWei = parseEther(amount).toString()

        const depositTx = await client.payment.deposit({
          creator: '', // Derived from private key
          to,
          amount: amountWei
        })

        const simulateInfo = await depositTx.simulate({
          denom: 'BNB'
        })

        const txResponse = await depositTx.broadcast({
          denom: 'BNB',
          gasLimit: Number(simulateInfo.gasLimit),
          gasPrice: simulateInfo.gasPrice,
          payer: '',
          granter: '',
          privateKey
        })

        return mcpToolRes.success({
          success: true,
          to,
          amount: amount + ' BNB',
          transactionHash: txResponse.transactionHash,
          network: gnfdNetwork
        })
      } catch (error) {
        return mcpToolRes.error(error, 'depositing to payment account')
      }
    }
  )

  // Withdraw from payment account
  server.tool(
    'gnfd_withdraw_from_payment',
    'Withdraw BNB from a payment account',
    {
      privateKey: z.string().describe('Private key for signing'),
      from: z.string().describe('Payment account address to withdraw from'),
      amount: z.string().describe('Amount to withdraw in BNB (e.g., "0.1")'),
      network: z.string().optional().describe('Network: mainnet or testnet (default: testnet)')
    },
    async ({ privateKey, from, amount, network }) => {
      try {
        const gnfdNetwork = parseNetwork(network)
        const client = getGreenFieldClient(gnfdNetwork)

        logger.info(`Withdrawing ${amount} BNB from payment account: ${from}`)

        const amountWei = parseEther(amount).toString()

        const withdrawTx = await client.payment.withdraw({
          creator: '', // Derived from private key
          from,
          amount: amountWei
        })

        const simulateInfo = await withdrawTx.simulate({
          denom: 'BNB'
        })

        const txResponse = await withdrawTx.broadcast({
          denom: 'BNB',
          gasLimit: Number(simulateInfo.gasLimit),
          gasPrice: simulateInfo.gasPrice,
          payer: '',
          granter: '',
          privateKey
        })

        return mcpToolRes.success({
          success: true,
          from,
          amount: amount + ' BNB',
          transactionHash: txResponse.transactionHash,
          network: gnfdNetwork
        })
      } catch (error) {
        return mcpToolRes.error(error, 'withdrawing from payment account')
      }
    }
  )

  // Get payment account info
  server.tool(
    'gnfd_get_payment_account_info',
    'Get detailed information about a payment account',
    {
      paymentAddress: z.string().describe('Payment account address'),
      network: z.string().optional().describe('Network: mainnet or testnet (default: testnet)')
    },
    async ({ paymentAddress, network }) => {
      try {
        const gnfdNetwork = parseNetwork(network)
        const client = getGreenFieldClient(gnfdNetwork)

        const accountInfo = await client.payment.getStreamRecord({
          account: paymentAddress
        })

        return mcpToolRes.success({
          paymentAddress,
          streamRecord: {
            account: accountInfo.streamRecord?.account,
            staticBalance: accountInfo.streamRecord?.staticBalance,
            bufferBalance: accountInfo.streamRecord?.bufferBalance,
            lockBalance: accountInfo.streamRecord?.lockBalance,
            netflowRate: accountInfo.streamRecord?.netflowRate,
            status: accountInfo.streamRecord?.status,
            settleTimestamp: accountInfo.streamRecord?.settleTimestamp,
            outFlowCount: accountInfo.streamRecord?.outFlowCount
          },
          network: gnfdNetwork
        })
      } catch (error) {
        return mcpToolRes.error(error, 'getting payment account info')
      }
    }
  )
}
