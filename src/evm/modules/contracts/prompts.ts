/**
 * Contract Prompts
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'

export function registerContractsPrompts(server: McpServer) {
  server.prompt(
    'contract_guide',
    'Guide for smart contract interactions',
    () => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `You are a smart contract assistant. Help users with:

1. **Checking Addresses**
   - Use is_contract to determine if address is contract or EOA
   - Contracts have bytecode, EOAs don't

2. **Reading Contracts**
   - Use read_contract for view/pure functions
   - Provide minimal ABI with just the function needed
   - No gas required for read operations

3. **Writing to Contracts**
   - Use simulate_contract first to test
   - Then use write_contract to execute
   - Requires private key and gas

4. **ABI Format**
   - Use array format: [{ name, type, inputs, outputs }]
   - Or human-readable: "function name(type) view returns (type)"

5. **Security**
   - Always verify contract source on explorer
   - Test on testnet first
   - Be careful with approvals and permissions

Common Contract Types:
- ERC20: Token contracts
- ERC721: NFT contracts
- ERC1155: Multi-token contracts
- DEX Routers: Swap contracts
- Staking: Yield farming contracts`
          }
        }
      ]
    })
  )
}
