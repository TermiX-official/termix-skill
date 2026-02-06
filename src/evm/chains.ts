/**
 * Chain Configuration
 *
 * Supported EVM chains with their configurations
 */

import {
  mainnet,
  bsc,
  polygon,
  arbitrum,
  optimism,
  base,
  sepolia,
  bscTestnet,
  polygonAmoy,
  arbitrumSepolia,
  optimismSepolia,
  baseSepolia
} from 'viem/chains'
import type { Chain } from 'viem'

// Chain ID to chain mapping
export const CHAINS: Record<number, Chain> = {
  // Mainnets
  1: mainnet,
  56: bsc,
  137: polygon,
  42161: arbitrum,
  10: optimism,
  8453: base,
  // Testnets
  11155111: sepolia,
  97: bscTestnet,
  80002: polygonAmoy,
  421614: arbitrumSepolia,
  11155420: optimismSepolia,
  84532: baseSepolia
}

// Chain name to chain ID mapping
export const CHAIN_NAMES: Record<string, number> = {
  // Mainnets
  ethereum: 1,
  mainnet: 1,
  eth: 1,
  bsc: 56,
  'bnb chain': 56,
  'binance smart chain': 56,
  bnb: 56,
  polygon: 137,
  matic: 137,
  arbitrum: 42161,
  arb: 42161,
  optimism: 10,
  op: 10,
  base: 8453,
  // Testnets
  sepolia: 11155111,
  'bsc testnet': 97,
  'bsc-testnet': 97,
  'polygon amoy': 80002,
  'arbitrum sepolia': 421614,
  'optimism sepolia': 11155420,
  'base sepolia': 84532
}

// Default chain
export const DEFAULT_CHAIN_ID = 56 // BSC

/**
 * Get chain by ID or name
 */
export function getChain(chainIdOrName: number | string): Chain {
  if (typeof chainIdOrName === 'number') {
    const chain = CHAINS[chainIdOrName]
    if (!chain) {
      throw new Error(`Unsupported chain ID: ${chainIdOrName}`)
    }
    return chain
  }

  const normalizedName = chainIdOrName.toLowerCase().trim()
  const chainId = CHAIN_NAMES[normalizedName]

  if (!chainId) {
    throw new Error(`Unsupported chain: ${chainIdOrName}`)
  }

  return CHAINS[chainId]
}

/**
 * Get chain ID from name or ID
 */
export function getChainId(chainIdOrName: number | string): number {
  if (typeof chainIdOrName === 'number') {
    if (!CHAINS[chainIdOrName]) {
      throw new Error(`Unsupported chain ID: ${chainIdOrName}`)
    }
    return chainIdOrName
  }

  const normalizedName = chainIdOrName.toLowerCase().trim()
  const chainId = CHAIN_NAMES[normalizedName]

  if (!chainId) {
    throw new Error(`Unsupported chain: ${chainIdOrName}`)
  }

  return chainId
}

/**
 * Get native token symbol for chain
 */
export function getNativeSymbol(chainId: number): string {
  const symbols: Record<number, string> = {
    1: 'ETH',
    56: 'BNB',
    137: 'MATIC',
    42161: 'ETH',
    10: 'ETH',
    8453: 'ETH',
    11155111: 'ETH',
    97: 'tBNB',
    80002: 'MATIC',
    421614: 'ETH',
    11155420: 'ETH',
    84532: 'ETH'
  }
  return symbols[chainId] || 'ETH'
}

/**
 * Get block explorer URL for chain
 */
export function getExplorerUrl(chainId: number): string {
  const explorers: Record<number, string> = {
    1: 'https://etherscan.io',
    56: 'https://bscscan.com',
    137: 'https://polygonscan.com',
    42161: 'https://arbiscan.io',
    10: 'https://optimistic.etherscan.io',
    8453: 'https://basescan.org',
    11155111: 'https://sepolia.etherscan.io',
    97: 'https://testnet.bscscan.com',
    80002: 'https://amoy.polygonscan.com',
    421614: 'https://sepolia.arbiscan.io',
    11155420: 'https://sepolia-optimism.etherscan.io',
    84532: 'https://sepolia.basescan.org'
  }
  return explorers[chainId] || 'https://etherscan.io'
}

/**
 * Get supported networks list
 */
export function getSupportedNetworks() {
  return Object.entries(CHAINS).map(([id, chain]) => ({
    chainId: parseInt(id),
    name: chain.name,
    nativeSymbol: getNativeSymbol(parseInt(id)),
    explorer: getExplorerUrl(parseInt(id)),
    testnet: chain.testnet || false
  }))
}
