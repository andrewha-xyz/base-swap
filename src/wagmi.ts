import { getDefaultConfig } from '@rainbow-me/rainbowkit'
import { base, baseSepolia } from 'wagmi/chains'

export const config = getDefaultConfig({
  appName: 'BaseSwap',
  projectId: 'baseswap-demo', // replace with WalletConnect project ID
  chains: [base, baseSepolia],
  ssr: false,
})
