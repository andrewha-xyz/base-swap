import { base, baseSepolia } from 'wagmi/chains'

export const CONTRACTS = {
  [base.id]: {
    simpleSwap: '' as `0x${string}`, // fill after mainnet deploy
  },
  [baseSepolia.id]: {
    simpleSwap: '' as `0x${string}`, // fill after testnet deploy
  },
}

export const TOKENS = {
  ETH: {
    symbol: 'ETH',
    name: 'Ethereum',
    decimals: 18,
    logo: 'https://assets.coingecko.com/coins/images/279/small/ethereum.png',
  },
  USDC: {
    symbol: 'USDC',
    name: 'USD Coin',
    decimals: 6,
    logo: 'https://assets.coingecko.com/coins/images/6319/small/usdc.png',
    address: {
      [base.id]: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913' as `0x${string}`,
      [baseSepolia.id]: '0x036CbD53842c5426634e7929541eC2318f3dCF7e' as `0x${string}`,
    },
  },
}

// Uniswap v3 on Base
export const UNISWAP = {
  swapRouter: '0x2626664c2603336E57B271c5C0b26F421741e481' as `0x${string}`,
  quoterV2: '0x3d4e44Eb1374240CE5F1B871ab261CD16335B76A' as `0x${string}`,
  WETH: '0x4200000000000000000000000000000000000006' as `0x${string}`,
  poolFee: 500,
}

export const SLIPPAGE_OPTIONS = [0.1, 0.5, 1, 3]
export const DEFAULT_SLIPPAGE = 0.5
