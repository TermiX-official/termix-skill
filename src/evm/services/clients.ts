/**
 * Viem Client Factories
 *
 * Creates public and wallet clients for blockchain interaction
 */

import { createPublicClient, createWalletClient, http } from 'viem'
import type { PublicClient, WalletClient, Chain, Account } from 'viem'
import { privateKeyToAccount } from 'viem/accounts'
import { getChain, DEFAULT_CHAIN_ID } from '../chains.js'

// Cache for public clients (one per chain)
const publicClientCache = new Map<number, PublicClient>()

/**
 * Get or create a public client for a chain
 */
export function getPublicClient(chainIdOrName?: number | string): PublicClient {
  const chain = chainIdOrName ? getChain(chainIdOrName) : getChain(DEFAULT_CHAIN_ID)
  const chainId = chain.id

  // Check cache
  let client = publicClientCache.get(chainId)
  if (client) {
    return client
  }

  // Create new client
  client = createPublicClient({
    chain,
    transport: http()
  })

  // Cache it
  publicClientCache.set(chainId, client)

  return client
}

/**
 * Create a wallet client with a private key
 * Note: Wallet clients are not cached for security
 */
export function getWalletClient(
  privateKey: string,
  chainIdOrName?: number | string
): { client: WalletClient; account: Account } {
  const chain = chainIdOrName ? getChain(chainIdOrName) : getChain(DEFAULT_CHAIN_ID)

  // Ensure private key has 0x prefix
  const formattedKey = privateKey.startsWith('0x') ? privateKey : `0x${privateKey}`

  const account = privateKeyToAccount(formattedKey as `0x${string}`)

  const client = createWalletClient({
    account,
    chain,
    transport: http()
  })

  return { client, account }
}

/**
 * Get address from private key
 */
export function getAddressFromPrivateKey(privateKey: string): string {
  const formattedKey = privateKey.startsWith('0x') ? privateKey : `0x${privateKey}`
  const account = privateKeyToAccount(formattedKey as `0x${string}`)
  return account.address
}
