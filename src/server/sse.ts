/**
 * SSE Transport for MCP Server
 */

import express from 'express'
import cors from 'cors'
import { SSEServerTransport } from '@modelcontextprotocol/sdk/server/sse.js'
import { createMcpServer } from './base.js'
import { logger } from '../utils/logger.js'

export async function createSseServer() {
  const app = express()
  const port = parseInt(process.env.PORT || '3001', 10)

  app.use(cors())
  app.use(express.json())

  // Store transports by session
  const transports = new Map<string, SSEServerTransport>()

  // SSE endpoint
  app.get('/sse', async (req, res) => {
    const sessionId = Math.random().toString(36).substring(7)
    logger.info(`New SSE connection: ${sessionId}`)

    const transport = new SSEServerTransport('/messages', res)
    transports.set(sessionId, transport)

    const server = createMcpServer()
    await server.connect(transport)

    res.on('close', () => {
      logger.info(`SSE connection closed: ${sessionId}`)
      transports.delete(sessionId)
    })
  })

  // Message endpoint
  app.post('/messages', async (req, res) => {
    // Find the transport for this request
    for (const transport of transports.values()) {
      try {
        await transport.handlePostMessage(req, res)
        return
      } catch (error) {
        // Try next transport
      }
    }
    res.status(404).json({ error: 'No active session' })
  })

  // Health check
  app.get('/health', (req, res) => {
    res.json({ status: 'ok', version: '1.0.0' })
  })

  app.listen(port, () => {
    logger.info(`MCP Server running on http://localhost:${port}`)
    logger.info(`SSE endpoint: http://localhost:${port}/sse`)
  })
}
