/**
 * Swap Module Registration
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { registerSwapTools } from './tools.js'
import { registerSwapPrompts } from './prompts.js'
import { logger } from '../../../utils/logger.js'

export function registerSwapModule(server: McpServer) {
  logger.info('Registering swap module...')

  registerSwapTools(server)
  registerSwapPrompts(server)

  logger.info('Swap module registered')
}
