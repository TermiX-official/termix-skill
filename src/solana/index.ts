/**
 * Solana Module Index
 * Entry point for Solana network operations in Termix Skill
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { registerSolanaModule } from './modules/index.js';
import { logger } from '../utils/logger.js';

export function registerSolana(server: McpServer) {
  logger.info('Registering Solana modules...');
  registerSolanaModule(server);
  logger.info('All Solana modules registered');
}

export * from './types.js';
export * from './solanaClient.js';
export * from './jupiterSwap.js';
export * from './pumpRaydium.js';
export * from './splToken.js';
