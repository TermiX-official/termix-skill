import { describe, it, expect } from 'vitest';
import { SolanaClient } from '../solanaClient.js';
import { defaultJupiterService, POPULAR_SOLANA_TOKENS } from '../jupiterSwap.js';
import { defaultSplTokenService } from '../splToken.js';

describe('Solana Module Tests', () => {
  describe('SolanaClient', () => {
    it('should initialize with default mainnet config', () => {
      const client = new SolanaClient();
      expect(client.getCluster()).toBe('mainnet-beta');
      expect(client.getRpcUrl()).toContain('solana.com');
    });

    it('should initialize with devnet cluster config', () => {
      const client = new SolanaClient({ cluster: 'devnet' });
      expect(client.getCluster()).toBe('devnet');
    });
  });

  describe('JupiterService', () => {
    it('should correctly resolve popular token symbols to mints', () => {
      expect(defaultJupiterService.resolveMint('SOL')).toBe(POPULAR_SOLANA_TOKENS.SOL.mint);
      expect(defaultJupiterService.resolveMint('USDC')).toBe(POPULAR_SOLANA_TOKENS.USDC.mint);
      expect(defaultJupiterService.resolveMint('BONK')).toBe(POPULAR_SOLANA_TOKENS.BONK.mint);
      expect(defaultJupiterService.resolveMint('CustomMintAddress123')).toBe('CustomMintAddress123');
    });
  });

  describe('SplTokenService', () => {
    it('should return token info for known token mints', async () => {
      const token = await defaultSplTokenService.getTokenInfo(POPULAR_SOLANA_TOKENS.USDC.mint);
      expect(token.symbol).toBe('USDC');
      expect(token.decimals).toBe(6);
    });
  });
});
