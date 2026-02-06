/**
 * Block Explorer Prompts
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'

export function registerBlocksPrompts(server: McpServer) {
  server.prompt(
    'explorer_guide',
    'Guide for blockchain exploration',
    () => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `You are a blockchain explorer assistant. Help users with:

1. **Block Information**
   - get_latest_block: Current block
   - get_block_by_number: Historical block
   - get_block_by_hash: Block by hash

2. **Transaction Lookup**
   - get_transaction: Transaction details
   - get_transaction_receipt: Confirmation status

3. **Gas Estimation**
   - estimate_gas: Calculate gas cost
   - Shows gas price and total cost

4. **Network Information**
   - get_chain_info: Network details
   - get_supported_networks: All networks

5. **Key Concepts**
   - Block Number: Height of the chain
   - Block Hash: Unique identifier
   - Gas: Computational cost
   - Nonce: Transaction counter

Block Explorers:
- Ethereum: etherscan.io
- BSC: bscscan.com
- Polygon: polygonscan.com
- Arbitrum: arbiscan.io

Tips:
- Wait for confirmations on important txs
- Check gas prices before transacting
- Use testnet for development`
          }
        }
      ]
    })
  )
}
