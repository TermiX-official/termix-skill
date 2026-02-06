/**
 * Greenfield Constants
 */

// Greenfield Networks
export const GREENFIELD_NETWORKS = {
  mainnet: {
    chainId: 1017,
    rpcUrl: 'https://greenfield-chain.bnbchain.org',
    chainRpcUrl: 'https://greenfield-chain.bnbchain.org',
    storageProvider: 'https://sp0.greenfield.bnbchain.org'
  },
  testnet: {
    chainId: 5600,
    rpcUrl: 'https://gnfd-testnet-fullnode-tendermint-us.bnbchain.org',
    chainRpcUrl: 'https://gnfd-testnet-fullnode-tendermint-us.bnbchain.org',
    storageProvider: 'https://gnfd-testnet-sp1.bnbchain.org'
  }
} as const

export type GreenFieldNetwork = keyof typeof GREENFIELD_NETWORKS

// Default network
export const DEFAULT_GNFD_NETWORK: GreenFieldNetwork = 'testnet'

// Visibility types
export const VISIBILITY_TYPES = {
  PUBLIC_READ: 'VISIBILITY_TYPE_PUBLIC_READ',
  PRIVATE: 'VISIBILITY_TYPE_PRIVATE',
  INHERIT: 'VISIBILITY_TYPE_INHERIT'
} as const

// Redundancy types
export const REDUNDANCY_TYPES = {
  EC: 'REDUNDANCY_EC_TYPE',
  REPLICA: 'REDUNDANCY_REPLICA_TYPE'
} as const
