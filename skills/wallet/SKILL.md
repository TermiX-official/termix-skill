---
name: wallet
description: Use this skill when users want to create blockchain wallets, generate private keys, derive addresses from private keys, check wallet balances, or manage wallet configurations. This includes generating new wallets with secure random private keys, importing existing wallets, viewing wallet addresses and balances across multiple networks (Ethereum, BNB Chain, Polygon, Arbitrum, etc.), and securely handling private keys. If the user mentions "wallet", "private key", "address", "balance check", or wants to create/import/manage a crypto wallet, use this skill.
---

# Wallet Skill

## Purpose

This skill enables Claude to help users create, manage, and interact with blockchain wallets across multiple EVM-compatible networks.

## Security First

**CRITICAL SECURITY RULES:**
1. NEVER log, display, or store private keys in responses unless explicitly generating a new wallet
2. NEVER include private keys in error messages or debug output
3. ALWAYS warn users to securely store their private keys
4. ALWAYS recommend users to backup their keys before any operation
5. For significant transactions, recommend using hardware wallets

## Supported Networks

- Ethereum Mainnet (Chain ID: 1)
- BNB Smart Chain (Chain ID: 56)
- Polygon (Chain ID: 137)
- Arbitrum (Chain ID: 42161)
- Optimism (Chain ID: 10)
- Base (Chain ID: 8453)
- BSC Testnet (Chain ID: 97)
- Sepolia (Chain ID: 11155111)

## Quick Start

### Create a New Wallet

```typescript
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts'

// Generate a new random private key
const privateKey = generatePrivateKey()

// Derive the account (address) from the private key
const account = privateKeyToAccount(privateKey)

console.log('Address:', account.address)
console.log('Private Key:', privateKey)
// WARNING: Store private key securely! Never share it!
```

### Derive Address from Private Key

```typescript
import { privateKeyToAccount } from 'viem/accounts'

const privateKey = '0x...' // User's private key
const account = privateKeyToAccount(privateKey)

console.log('Address:', account.address)
```

### Check Wallet Balance

```typescript
import { createPublicClient, http, formatEther } from 'viem'
import { mainnet, bsc, polygon } from 'viem/chains'

// Create a public client for the target network
const client = createPublicClient({
  chain: bsc, // or mainnet, polygon, etc.
  transport: http()
})

// Get native token balance
const balance = await client.getBalance({
  address: '0x...'
})

console.log('Balance:', formatEther(balance), 'BNB')
```

### Check ERC20 Token Balance

```typescript
import { createPublicClient, http, formatUnits } from 'viem'
import { bsc } from 'viem/chains'

const ERC20_ABI = [
  {
    name: 'balanceOf',
    type: 'function',
    inputs: [{ name: 'account', type: 'address' }],
    outputs: [{ name: 'balance', type: 'uint256' }]
  },
  {
    name: 'decimals',
    type: 'function',
    inputs: [],
    outputs: [{ name: '', type: 'uint8' }]
  }
]

const client = createPublicClient({
  chain: bsc,
  transport: http()
})

const tokenAddress = '0x...' // ERC20 token contract address
const walletAddress = '0x...'

const [balance, decimals] = await Promise.all([
  client.readContract({
    address: tokenAddress,
    abi: ERC20_ABI,
    functionName: 'balanceOf',
    args: [walletAddress]
  }),
  client.readContract({
    address: tokenAddress,
    abi: ERC20_ABI,
    functionName: 'decimals'
  })
])

console.log('Token Balance:', formatUnits(balance, decimals))
```

## Common Operations

### 1. Generate Multiple Wallets

When users need to generate multiple wallets for different purposes:

```typescript
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts'

const wallets = []
for (let i = 0; i < 5; i++) {
  const privateKey = generatePrivateKey()
  const account = privateKeyToAccount(privateKey)
  wallets.push({
    index: i + 1,
    address: account.address,
    privateKey: privateKey
  })
}

// Display addresses only (safe)
wallets.forEach(w => console.log(`Wallet ${w.index}: ${w.address}`))

// Return private keys only once, with security warning
console.log('\n⚠️ IMPORTANT: Save these private keys securely!')
console.log('Never share them. Anyone with access can control your funds.\n')
```

### 2. Validate Address Format

```typescript
import { isAddress, getAddress } from 'viem'

const address = '0x...'

// Check if valid address format
if (isAddress(address)) {
  // Get checksummed address
  const checksummed = getAddress(address)
  console.log('Valid address:', checksummed)
} else {
  console.log('Invalid address format')
}
```

### 3. Check Balances Across Multiple Networks

```typescript
import { createPublicClient, http, formatEther } from 'viem'
import { mainnet, bsc, polygon, arbitrum } from 'viem/chains'

const chains = [
  { chain: mainnet, name: 'Ethereum', symbol: 'ETH' },
  { chain: bsc, name: 'BNB Chain', symbol: 'BNB' },
  { chain: polygon, name: 'Polygon', symbol: 'MATIC' },
  { chain: arbitrum, name: 'Arbitrum', symbol: 'ETH' }
]

const walletAddress = '0x...'

const balances = await Promise.all(
  chains.map(async ({ chain, name, symbol }) => {
    const client = createPublicClient({
      chain,
      transport: http()
    })
    const balance = await client.getBalance({ address: walletAddress })
    return { name, symbol, balance: formatEther(balance) }
  })
)

balances.forEach(b => {
  console.log(`${b.name}: ${b.balance} ${b.symbol}`)
})
```

## Best Practices

### Private Key Storage

1. **Never store private keys in plain text files**
2. **Use environment variables for development**
3. **Use secure key management for production** (KMS, HSM, etc.)
4. **Consider using HD wallets** for managing multiple accounts

### Creating Wallet Safely

When helping users create wallets:

1. Generate the wallet
2. Display the address
3. Display the private key ONCE with clear warnings
4. Instruct user to:
   - Write down the private key on paper
   - Store it in a password manager
   - NEVER share it with anyone
   - Test with small amounts first

### Example User Interaction

**User:** "Create a new wallet for me"

**Response:**
```
I've created a new wallet for you:

📍 Address: 0x742d35Cc6634C0532925a3b844Bc9e7595f56E47

🔐 Private Key: 0x4c0883a69102937d6231471b5dbb6204fe512...

⚠️ IMPORTANT SECURITY NOTICE:
1. This private key grants FULL control over this wallet
2. SAVE IT NOW - it will not be shown again
3. Store it securely (paper backup, password manager)
4. NEVER share it with anyone
5. Anyone with this key can steal all your funds

✅ Your wallet is ready to use on any EVM-compatible network!
```

## Error Handling

### Common Errors

| Error | Cause | Solution |
|-------|-------|----------|
| Invalid private key | Wrong format/length | Ensure 64 hex chars with 0x prefix |
| Invalid address | Wrong format | Check address is 42 chars with 0x prefix |
| Network error | RPC unavailable | Try alternative RPC endpoint |

### Example Error Handling

```typescript
import { privateKeyToAccount } from 'viem/accounts'

try {
  const account = privateKeyToAccount(privateKey)
  console.log('Address:', account.address)
} catch (error) {
  if (error.message.includes('invalid private key')) {
    console.log('Error: Invalid private key format. Please check:')
    console.log('- Key should be 64 hexadecimal characters')
    console.log('- Key should start with 0x')
  } else {
    console.log('Unexpected error:', error.message)
  }
}
```

## References

- [Viem Documentation](https://viem.sh)
- [EVM Networks](https://chainlist.org)
- [BIP-39 Mnemonic Standard](https://github.com/bitcoin/bips/blob/master/bip-0039.mediawiki)
