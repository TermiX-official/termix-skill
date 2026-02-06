/**
 * Wallet Module Registration
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { registerWalletTools } from './tools.js'
import { registerWalletPrompts } from './prompts.js'
import { logger } from '../../../utils/logger.js'

export function registerWalletModule(server: McpServer) {
  logger.info('Registering wallet module...')

  registerWalletTools(server)
  registerWalletPrompts(server)

  logger.info('Wallet module registered')
}
