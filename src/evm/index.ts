/**
 * EVM Module Registration
 *
 * Registers all EVM-related tools and prompts with the MCP server
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { registerWalletModule } from './modules/wallet/index.js'
import { registerTokensModule } from './modules/tokens/index.js'
import { registerSwapModule } from './modules/swap/index.js'
import { registerBridgeModule } from './modules/bridge/index.js'
import { registerNftModule } from './modules/nft/index.js'
import { registerContractsModule } from './modules/contracts/index.js'
import { registerBlocksModule } from './modules/blocks/index.js'
import { logger } from '../utils/logger.js'

export function registerEvm(server: McpServer) {
  logger.info('Registering EVM modules...')

  // Core modules
  registerWalletModule(server)
  registerTokensModule(server)

  // DeFi modules (OKX API)
  registerSwapModule(server)
  registerBridgeModule(server)

  // NFT module
  registerNftModule(server)

  // Contract interaction module
  registerContractsModule(server)

  // Block explorer module
  registerBlocksModule(server)

  logger.info('All EVM modules registered')
}
