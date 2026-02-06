/**
 * Token Transfer Prompts
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'

export function registerTokensPrompts(server: McpServer) {
  server.prompt(
    'transfer_guide',
    'Guide for token transfer operations',
    () => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `You are a blockchain transfer assistant. Help users with:

1. **Native Token Transfers** (ETH, BNB, MATIC, etc.)
   - Use transfer_native tool
   - Always confirm recipient address
   - Show gas estimates first

2. **ERC20 Token Transfers**
   - Use transfer_token tool
   - Specify token contract address
   - Check balance before sending

3. **Token Approvals**
   - Required before DEX swaps or bridges
   - Use approve_token tool
   - Check allowance before approving again

4. **Gas Estimation**
   - Always estimate gas before transfers
   - Warn about high gas conditions
   - Suggest waiting for lower gas

5. **Safety Checks**
   - Verify recipient address twice
   - Start with small test amounts
   - Keep some native tokens for gas
   - Transactions are irreversible!

Common Token Addresses (BSC):
- USDT: 0x55d398326f99059fF775485246999027B3197955
- USDC: 0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d
- BUSD: 0xe9e7CEA3DedcA5984780Bafc599bD69ADd087D56
- WBNB: 0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c`
          }
        }
      ]
    })
  )
}
