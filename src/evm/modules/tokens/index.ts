/**
 * Tokens Module Registration
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { registerTokensTools } from './tools.js'
import { registerTokensPrompts } from './prompts.js'
import { logger } from '../../../utils/logger.js'

export function registerTokensModule(server: McpServer) {
  logger.info('Registering tokens module...')

  registerTokensTools(server)
  registerTokensPrompts(server)

  logger.info('Tokens module registered')
}
