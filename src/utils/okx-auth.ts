/**
 * OKX API Authentication Utility
 *
 * Handles request signing for OKX DEX and Cross-Chain APIs
 * Reference: https://github.com/okx/dex-api-library
 */

import crypto from 'crypto'

export interface OKXCredentials {
  apiKey: string
  secretKey: string
  passphrase: string
  projectId: string
}

/**
 * Get OKX credentials from environment
 */
export function getOKXCredentials(): OKXCredentials {
  const apiKey = process.env.OKX_API_KEY
  const secretKey = process.env.OKX_SECRET_KEY
  const passphrase = process.env.OKX_API_PASSPHRASE
  const projectId = process.env.OKX_PROJECT_ID

  if (!apiKey || !secretKey || !passphrase || !projectId) {
    throw new Error(
      'OKX credentials not configured. Please set OKX_API_KEY, OKX_SECRET_KEY, OKX_API_PASSPHRASE, and OKX_PROJECT_ID environment variables.'
    )
  }

  return { apiKey, secretKey, passphrase, projectId }
}

/**
 * Generate HMAC-SHA256 signature for OKX API
 */
function generateSignature(
  timestamp: string,
  method: string,
  requestPath: string,
  body: string,
  secretKey: string
): string {
  const stringToSign = timestamp + method.toUpperCase() + requestPath + body
  return crypto.createHmac('sha256', secretKey).update(stringToSign).digest('base64')
}

/**
 * Generate OKX API headers for authenticated requests
 */
export function getOKXHeaders(
  method: string,
  requestPath: string,
  body: string = ''
): Record<string, string> {
  const credentials = getOKXCredentials()
  const timestamp = new Date().toISOString()

  const signature = generateSignature(
    timestamp,
    method,
    requestPath,
    body,
    credentials.secretKey
  )

  return {
    'OK-ACCESS-KEY': credentials.apiKey,
    'OK-ACCESS-SIGN': signature,
    'OK-ACCESS-PASSPHRASE': credentials.passphrase,
    'OK-ACCESS-TIMESTAMP': timestamp,
    'OK-ACCESS-PROJECT': credentials.projectId,
    'Content-Type': 'application/json'
  }
}

/**
 * OKX API Base URLs
 */
export const OKX_API = {
  // DEX Swap API (v6)
  SWAP_BASE: 'https://web3.okx.com/api/v6/dex/aggregator',
  SWAP_QUOTE: '/quote',
  SWAP_EXECUTE: '/swap',
  SWAP_TOKENS: '/all-tokens',
  SWAP_LIQUIDITY: '/liquidity',

  // Cross-Chain Bridge API (v5)
  BRIDGE_BASE: 'https://web3.okx.com/api/v5/dex/cross-chain',
  BRIDGE_SUPPORTED_CHAINS: '/supported/chain',
  BRIDGE_SUPPORTED_TOKENS: '/supported/tokens',
  BRIDGE_SUPPORTED_BRIDGES: '/supported/bridges',
  BRIDGE_QUOTE: '/quote',
  BRIDGE_BUILD_TX: '/build-tx'
}

/**
 * OKX Chain IDs
 */
export const OKX_CHAIN_IDS: Record<number, string> = {
  1: '1',        // Ethereum
  56: '56',      // BSC
  137: '137',    // Polygon
  42161: '42161', // Arbitrum
  10: '10',      // Optimism
  8453: '8453',  // Base
  43114: '43114', // Avalanche
  250: '250',    // Fantom
  324: '324',    // zkSync Era
  59144: '59144', // Linea
  534352: '534352', // Scroll
  // Testnets
  11155111: '11155111', // Sepolia
  97: '97'       // BSC Testnet
}

/**
 * Make authenticated request to OKX API
 */
export async function okxRequest<T>(
  method: 'GET' | 'POST',
  baseUrl: string,
  path: string,
  params?: Record<string, string>,
  body?: object
): Promise<T> {
  let url = baseUrl + path
  let requestPath = path

  // Add query params for GET requests
  if (method === 'GET' && params) {
    const queryString = new URLSearchParams(params).toString()
    url += '?' + queryString
    requestPath += '?' + queryString
  }

  const bodyString = body ? JSON.stringify(body) : ''
  const headers = getOKXHeaders(method, requestPath, bodyString)

  const response = await fetch(url, {
    method,
    headers,
    body: method === 'POST' ? bodyString : undefined
  })

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`OKX API error: ${response.status} - ${errorText}`)
  }

  const data = await response.json()

  if (data.code !== '0') {
    throw new Error(`OKX API error: ${data.code} - ${data.msg}`)
  }

  return data.data as T
}
