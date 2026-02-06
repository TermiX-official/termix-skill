/**
 * Greenfield Client Service
 *
 * Creates and manages Greenfield SDK client instances
 */

import { Client } from '@bnb-chain/greenfield-js-sdk'
import { GREENFIELD_NETWORKS, DEFAULT_GNFD_NETWORK, type GreenFieldNetwork } from '../constants.js'
import { logger } from '../../utils/logger.js'

// Client cache
const clientCache = new Map<string, Client>()

/**
 * Get or create a Greenfield client
 */
export function getGreenFieldClient(network: GreenFieldNetwork = DEFAULT_GNFD_NETWORK): Client {
  // Check cache
  const cached = clientCache.get(network)
  if (cached) {
    return cached
  }

  const config = GREENFIELD_NETWORKS[network]
  if (!config) {
    throw new Error(`Unknown Greenfield network: ${network}`)
  }

  logger.info(`Creating Greenfield client for ${network}`)

  const client = Client.create(config.rpcUrl, String(config.chainId))

  clientCache.set(network, client)

  return client
}

/**
 * Get network configuration
 */
export function getNetworkConfig(network: GreenFieldNetwork = DEFAULT_GNFD_NETWORK) {
  const config = GREENFIELD_NETWORKS[network]
  if (!config) {
    throw new Error(`Unknown Greenfield network: ${network}`)
  }
  return config
}

/**
 * Parse network from string input
 */
export function parseNetwork(network?: string): GreenFieldNetwork {
  if (!network) return DEFAULT_GNFD_NETWORK

  const normalized = network.toLowerCase().trim()

  if (normalized === 'mainnet' || normalized === 'gnfd-mainnet') {
    return 'mainnet'
  }

  if (normalized === 'testnet' || normalized === 'gnfd-testnet') {
    return 'testnet'
  }

  return DEFAULT_GNFD_NETWORK
}
