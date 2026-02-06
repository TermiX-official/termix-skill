#!/usr/bin/env node

/**
 * Termix Skill - MCP Server Entry Point
 *
 * This MCP server provides blockchain operations for Claude,
 * including wallet management, token transfers, swaps, and bridges.
 *
 * Based on the architecture of BNB Chain MCP (https://github.com/bnb-chain/bnbchain-mcp)
 */

import { config } from 'dotenv'
config()

import { createStdioServer } from './server/stdio.js'
import { createSseServer } from './server/sse.js'
import { logger } from './utils/logger.js'

const isSSE = process.argv.includes('--sse')

async function main() {
  try {
    if (isSSE) {
      logger.info('Starting Termix Skill MCP Server in SSE mode...')
      await createSseServer()
    } else {
      logger.info('Starting Termix Skill MCP Server in stdio mode...')
      await createStdioServer()
    }
  } catch (error) {
    logger.error('Failed to start server:', error)
    process.exit(1)
  }
}

main()
