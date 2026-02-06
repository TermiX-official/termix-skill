/**
 * Contracts Module Registration
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { registerContractsTools } from './tools.js'
import { registerContractsPrompts } from './prompts.js'
import { logger } from '../../../utils/logger.js'

export function registerContractsModule(server: McpServer) {
  logger.info('Registering contracts module...')

  registerContractsTools(server)
  registerContractsPrompts(server)

  logger.info('Contracts module registered')
}
