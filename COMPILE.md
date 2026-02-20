# Contract Compilation & Deployment

Hardhat requires Node.js 22 LTS. This machine runs Node 25.

## Setup (one-time)
```bash
# Install nvm if needed
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash

# Install Node 22 LTS
nvm install 22
nvm use 22

# Install deps
npm install
```

## Compile
```bash
nvm use 22
npx hardhat --config hardhat.config.cjs compile
```

## Deploy to Base Sepolia (testnet)
```bash
cp .env.example .env
# Fill in PRIVATE_KEY and BASE_SEPOLIA_RPC_URL
nvm use 22
npm run deploy:testnet
# Copy the deployed address → src/config.ts → CONTRACTS[baseSepolia.id].simpleSwap
```

## Deploy to Base Mainnet
```bash
nvm use 22
npm run deploy:mainnet
# Copy the deployed address → src/config.ts → CONTRACTS[base.id].simpleSwap
```

## Verify on Basescan
```bash
nvm use 22
npx hardhat --config hardhat.config.cjs verify --network base <CONTRACT_ADDRESS> \
  "0x2626664c2603336E57B271c5C0b26F421741e481" \
  "0x3d4e44Eb1374240CE5F1B871ab261CD16335B76A"
```
