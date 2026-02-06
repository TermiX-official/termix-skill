/**
 * Greenfield Module Registration
 *
 * Registers all Greenfield-related tools and prompts with the MCP server
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { registerStorageTools, registerAccountTools, registerPaymentTools } from './tools/index.js'
import { registerGreenfieldPrompts } from './prompts.js'
import { logger } from '../utils/logger.js'

export function registerGreenfield(server: McpServer) {
  logger.info('Registering Greenfield modules...')

  // Register all Greenfield tools
  registerStorageTools(server)
  registerAccountTools(server)
  registerPaymentTools(server)

  // Register prompts
  registerGreenfieldPrompts(server)

  logger.info('Greenfield modules registered')
}
