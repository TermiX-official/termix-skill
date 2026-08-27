/**
 * Base MCP Server Configuration
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { registerEvm } from '../evm/index.js'
import { registerGreenfield } from '../gnfd/index.js'
import { registerSolana } from '../solana/index.js'
import { logger } from '../utils/logger.js'

export function createMcpServer(): McpServer {
  const server = new McpServer({
    name: 'termix-skill',
    version: '1.0.0'
  })

  // Register all EVM modules
  registerEvm(server)

  // Register Greenfield modules
  registerGreenfield(server)

  // Register Solana modules
  registerSolana(server)

  logger.info('MCP Server initialized with all modules')

  return server
}
