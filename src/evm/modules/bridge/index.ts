/**
 * Bridge Module Registration
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { registerBridgeTools } from './tools.js'
import { registerBridgePrompts } from './prompts.js'
import { logger } from '../../../utils/logger.js'

export function registerBridgeModule(server: McpServer) {
  logger.info('Registering bridge module...')

  registerBridgeTools(server)
  registerBridgePrompts(server)

  logger.info('Bridge module registered')
}
