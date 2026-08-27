---
name: solana
description: Solana blockchain operations including wallet balances, Jupiter v6 token swaps, Pump.fun bonding curves, Raydium liquidity pools, and SPL token transfers.
---

# Solana Operations Skill

This skill provides comprehensive capabilities for the Solana blockchain, enabling AI agents to query balances, route token swaps via Jupiter Aggregator v6, inspect Pump.fun meme coins, and analyze Raydium liquidity pools.

## Available Tools

| Tool Name | Description | Parameters |
|---|---|---|
| `solana_get_balance` | Get SOL balance and all SPL token balances for a wallet address | `address` (string) |
| `solana_jupiter_quote` | Get the most optimized swap route and expected output via Jupiter v6 | `inputToken`, `outputToken`, `amount`, `slippageBps` (optional) |
| `solana_jupiter_swap` | Construct a ready-to-sign serialized swap transaction | `userPublicKey`, `inputToken`, `outputToken`, `amount`, `slippageBps` (optional) |
| `solana_pump_fun_info` | Query Pump.fun token bonding curve reserves, market cap, and completion status | `mint` (string) |
| `solana_raydium_pools` | Get Raydium liquidity pool details, TVL, and 24h volume for a token | `mint` (string) |
| `solana_get_token_info` | Lookup SPL token metadata, decimals, and supply | `token` (symbol or mint address) |

## Usage Examples

### 1. Check Wallet Balances
```typescript
const balance = await use_tool('solana_get_balance', {
  address: '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU'
});
```

### 2. Get Swap Quote via Jupiter
```typescript
const quote = await use_tool('solana_jupiter_quote', {
  inputToken: 'SOL',
  outputToken: 'USDC',
  amount: '1000000000',
  slippageBps: 50
});
```

### 3. Inspect Pump.fun Meme Coin
```typescript
const coinData = await use_tool('solana_pump_fun_info', {
  mint: 'CzLSujWBLFsSjncfkh59rUFqvqdEsRhiXucDweOiBAGS'
});
```
