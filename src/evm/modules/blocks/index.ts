/**
 * Blocks Module Registration
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { registerBlocksTools } from './tools.js'
import { registerBlocksPrompts } from './prompts.js'
import { logger } from '../../../utils/logger.js'

export function registerBlocksModule(server: McpServer) {
  logger.info('Registering blocks module...')

  registerBlocksTools(server)
  registerBlocksPrompts(server)

  logger.info('Blocks module registered')
}
