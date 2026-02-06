/**
 * Stdio Transport for MCP Server
 */

import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { createMcpServer } from './base.js'
import { logger } from '../utils/logger.js'

export async function createStdioServer() {
  const server = createMcpServer()
  const transport = new StdioServerTransport()

  await server.connect(transport)
  logger.info('MCP Server running on stdio')
}
