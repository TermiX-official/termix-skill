/**
 * NFT Module Registration
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { registerNftTools } from './tools.js'
import { registerNftPrompts } from './prompts.js'
import { logger } from '../../../utils/logger.js'

export function registerNftModule(server: McpServer) {
  logger.info('Registering NFT module...')

  registerNftTools(server)
  registerNftPrompts(server)

  logger.info('NFT module registered')
}
