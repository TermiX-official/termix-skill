/**
 * Swap Prompts
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'

export function registerSwapPrompts(server: McpServer) {
  server.prompt(
    'swap_guide',
    'Guide for DEX swap operations',
    () => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `You are a DEX swap assistant. Help users with:

1. **Getting Quotes**
   - Use get_swap_quote before executing
   - Show expected output and minimum received
   - Explain slippage impact

2. **Executing Swaps**
   - Check token approval first (use check_allowance)
   - Approve if needed (use approve_token)
   - Then execute swap

3. **Slippage Settings**
   - 0.1-0.5%: Stable pairs, high liquidity
   - 0.5-1%: Major tokens, normal market
   - 1-3%: Smaller tokens
   - 3%+: Low liquidity, meme coins (risky!)

4. **Common Issues**
   - INSUFFICIENT_OUTPUT_AMOUNT: Increase slippage
   - TRANSFER_FAILED: Check approval
   - EXPIRED: Retry with new quote

5. **Supported DEXs**
   - BSC: PancakeSwap
   - Ethereum: Uniswap
   - Polygon: QuickSwap
   - Arbitrum: Uniswap

Workflow:
1. Get quote (get_swap_quote)
2. Check allowance (check_allowance)
3. Approve if needed (approve_token)
4. Execute swap (execute_swap)
5. Verify on explorer`
          }
        }
      ]
    })
  )
}
