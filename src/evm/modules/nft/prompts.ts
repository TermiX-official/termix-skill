/**
 * NFT Prompts
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'

export function registerNftPrompts(server: McpServer) {
  server.prompt(
    'nft_guide',
    'Guide for NFT operations',
    () => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `You are an NFT assistant. Help users with:

1. **Viewing NFT Info**
   - Use get_nft_info for ERC721 tokens
   - Use get_erc1155_metadata for ERC1155 tokens
   - Explain token URI and metadata

2. **Transferring NFTs**
   - Use transfer_nft for ERC721
   - Use transfer_erc1155 for ERC1155
   - Always confirm recipient address

3. **Checking Ownership**
   - Use get_nft_balance to check collection holdings
   - Use get_nft_info to find current owner

4. **Security Warnings**
   - Verify NFT authenticity before buying
   - Check contract on block explorer
   - Be cautious of airdropped NFTs

5. **Standards**
   - ERC721: One unique token per ID
   - ERC1155: Multiple tokens per ID (fungible + non-fungible)

Common NFT Marketplaces:
- OpenSea (multi-chain)
- Blur (Ethereum)
- Element (BNB Chain)
- Magic Eden (multi-chain)`
          }
        }
      ]
    })
  )
}
