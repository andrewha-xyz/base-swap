import { ethers } from 'hardhat'

// Uniswap v3 on Base
const SWAP_ROUTER = '0x2626664c2603336E57B271c5C0b26F421741e481'
const QUOTER_V2 = '0x3d4e44Eb1374240CE5F1B871ab261CD16335B76A'

async function main() {
  const [deployer] = await ethers.getSigners()
  console.log('Deploying with:', deployer.address)

  const network = await ethers.provider.getNetwork()
  console.log('Network:', network.name, '(chainId:', network.chainId.toString(), ')')

  const SimpleSwap = await ethers.getContractFactory('SimpleSwap')
  console.log('Deploying SimpleSwap...')

  const simpleSwap = await SimpleSwap.deploy(SWAP_ROUTER, QUOTER_V2)
  await simpleSwap.waitForDeployment()

  const address = await simpleSwap.getAddress()
  console.log('✅ SimpleSwap deployed to:', address)
  console.log('')
  console.log('Next steps:')
  console.log(`  1. Update src/config.ts with address: "${address}"`)
  console.log(`  2. Verify: npx hardhat verify --network ${network.name} ${address} "${SWAP_ROUTER}" "${QUOTER_V2}"`)
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
