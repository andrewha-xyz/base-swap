import { useState } from 'react'
import { useAccount, useChainId, useBalance, useWriteContract, useWaitForTransactionReceipt } from 'wagmi'
import { parseEther, parseUnits, formatEther, formatUnits } from 'viem'
import { ConnectButton } from '@rainbow-me/rainbowkit'
import { type SwapDirection, useSwapQuote } from '../hooks/useSwapQuote'
import { CONTRACTS, TOKENS, SLIPPAGE_OPTIONS, DEFAULT_SLIPPAGE } from '../config'

const SIMPLE_SWAP_ABI = [
  {
    name: 'swapETHForUSDC',
    type: 'function',
    stateMutability: 'payable',
    inputs: [
      { name: 'amountOutMinimum', type: 'uint256' },
      { name: 'recipient', type: 'address' },
    ],
    outputs: [{ name: 'amountOut', type: 'uint256' }],
  },
  {
    name: 'swapUSDCForETH',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'amountIn', type: 'uint256' },
      { name: 'amountOutMinimum', type: 'uint256' },
      { name: 'recipient', type: 'address' },
    ],
    outputs: [{ name: 'amountOut', type: 'uint256' }],
  },
] as const

const ERC20_ABI = [
  {
    name: 'approve',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [{ name: 'spender', type: 'address' }, { name: 'amount', type: 'uint256' }],
    outputs: [{ name: '', type: 'bool' }],
  },
  {
    name: 'allowance',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'owner', type: 'address' }, { name: 'spender', type: 'address' }],
    outputs: [{ name: '', type: 'uint256' }],
  },
] as const

export default function SwapCard() {
  const { address, isConnected } = useAccount()
  const chainId = useChainId()
  const [direction, setDirection] = useState<SwapDirection>('ETH_TO_USDC')
  const [inputAmount, setInputAmount] = useState('')
  const [slippage, setSlippage] = useState(DEFAULT_SLIPPAGE)
  const [customSlippage, setCustomSlippage] = useState('')
  const [showSlippage, setShowSlippage] = useState(false)
  const [txHash, setTxHash] = useState<`0x${string}` | null>(null)

  const usdcAddress = TOKENS.USDC.address[chainId as keyof typeof TOKENS.USDC.address]
  const contractAddress = CONTRACTS[chainId as keyof typeof CONTRACTS]?.simpleSwap

  const { data: ethBalance } = useBalance({ address })
  const { data: usdcBalance } = useBalance({ address, token: usdcAddress })

  const { quote, loading: quoteLoading, error: quoteError } = useSwapQuote(direction, inputAmount)

  const { writeContractAsync } = useWriteContract()
  const { isLoading: isTxPending, isSuccess: isTxSuccess } = useWaitForTransactionReceipt({
    hash: txHash ?? undefined,
  })

  const fromToken = direction === 'ETH_TO_USDC' ? 'ETH' : 'USDC'
  const toToken = direction === 'ETH_TO_USDC' ? 'USDC' : 'ETH'
  const fromBalance = direction === 'ETH_TO_USDC' ? ethBalance : usdcBalance
  const activeSlippage = customSlippage ? parseFloat(customSlippage) : slippage

  const handleFlip = () => {
    setDirection(d => d === 'ETH_TO_USDC' ? 'USDC_TO_ETH' : 'ETH_TO_USDC')
    setInputAmount('')
  }

  const handleMax = () => {
    if (!fromBalance) return
    const val = direction === 'ETH_TO_USDC'
      ? parseFloat(formatEther(fromBalance.value - parseEther('0.001'))).toFixed(6) // reserve gas
      : parseFloat(formatUnits(fromBalance.value, 6)).toFixed(2)
    setInputAmount(String(Math.max(0, parseFloat(val))))
  }

  const handleSwap = async () => {
    if (!address || !contractAddress || !inputAmount || !quote) return

    try {
      const quoteValue = parseFloat(quote)
      const minOut = quoteValue * (1 - activeSlippage / 100)

      if (direction === 'ETH_TO_USDC') {
        const ethIn = parseEther(inputAmount)
        const minUsdc = parseUnits(minOut.toFixed(6), 6)

        const hash = await writeContractAsync({
          address: contractAddress,
          abi: SIMPLE_SWAP_ABI,
          functionName: 'swapETHForUSDC',
          args: [minUsdc, address],
          value: ethIn,
        })
        setTxHash(hash)
      } else {
        const usdcIn = parseUnits(inputAmount, 6)
        const minEth = parseEther(minOut.toFixed(18))

        // Approve first
        await writeContractAsync({
          address: usdcAddress,
          abi: ERC20_ABI,
          functionName: 'approve',
          args: [contractAddress, usdcIn],
        })

        const hash = await writeContractAsync({
          address: contractAddress,
          abi: SIMPLE_SWAP_ABI,
          functionName: 'swapUSDCForETH',
          args: [usdcIn, minEth, address],
        })
        setTxHash(hash)
      }
    } catch (e: any) {
      console.error('Swap failed:', e)
    }
  }

  const canSwap = isConnected && inputAmount && parseFloat(inputAmount) > 0 && quote && !quoteLoading && !!contractAddress

  const exchangeRate = quote && inputAmount && parseFloat(inputAmount) > 0
    ? direction === 'ETH_TO_USDC'
      ? `1 ETH = ${(parseFloat(quote) / parseFloat(inputAmount)).toFixed(2)} USDC`
      : `1 USDC = ${(parseFloat(quote) / parseFloat(inputAmount)).toFixed(8)} ETH`
    : null

  return (
    <div className="w-full max-w-md mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold text-white">Swap</h1>
        <button
          onClick={() => setShowSlippage(!showSlippage)}
          className="text-gray-400 hover:text-white transition-colors p-1"
          title="Slippage settings"
        >
          ⚙️
        </button>
      </div>

      {/* Slippage Settings */}
      {showSlippage && (
        <div className="mb-4 p-4 bg-gray-800 rounded-xl border border-gray-700">
          <p className="text-sm text-gray-400 mb-3">Slippage tolerance</p>
          <div className="flex gap-2 flex-wrap">
            {SLIPPAGE_OPTIONS.map(opt => (
              <button
                key={opt}
                onClick={() => { setSlippage(opt); setCustomSlippage('') }}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  slippage === opt && !customSlippage
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                {opt}%
              </button>
            ))}
            <div className="flex items-center bg-gray-700 rounded-lg px-3 py-1.5">
              <input
                type="number"
                placeholder="Custom"
                value={customSlippage}
                onChange={e => setCustomSlippage(e.target.value)}
                className="w-16 bg-transparent text-sm text-white outline-none"
              />
              <span className="text-gray-400 text-sm">%</span>
            </div>
          </div>
        </div>
      )}

      {/* Swap Card */}
      <div className="bg-gray-900 rounded-2xl p-1 border border-gray-800">
        {/* From Token */}
        <div className="bg-gray-800 rounded-xl p-4 mb-1">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm text-gray-400">Sell</span>
            {fromBalance && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-400">
                  Balance: {direction === 'ETH_TO_USDC'
                    ? parseFloat(formatEther(fromBalance.value)).toFixed(4)
                    : parseFloat(formatUnits(fromBalance.value, 6)).toFixed(2)
                  }
                </span>
                <button
                  onClick={handleMax}
                  className="text-xs text-blue-400 hover:text-blue-300 font-medium"
                >
                  MAX
                </button>
              </div>
            )}
          </div>
          <div className="flex items-center gap-3">
            <input
              type="number"
              placeholder="0"
              value={inputAmount}
              onChange={e => setInputAmount(e.target.value)}
              className="flex-1 bg-transparent text-3xl font-medium text-white outline-none placeholder-gray-600"
            />
            <div className="flex items-center gap-2 bg-gray-700 rounded-xl px-3 py-2">
              <span className="text-white font-semibold">{fromToken}</span>
            </div>
          </div>
        </div>

        {/* Flip Button */}
        <div className="flex justify-center -my-0.5 relative z-10">
          <button
            onClick={handleFlip}
            className="bg-gray-800 hover:bg-gray-700 border-4 border-gray-900 text-gray-400 hover:text-white w-10 h-10 rounded-xl flex items-center justify-center transition-all"
          >
            ↕
          </button>
        </div>

        {/* To Token */}
        <div className="bg-gray-800 rounded-xl p-4 mt-1">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm text-gray-400">Buy</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex-1 text-3xl font-medium text-white">
              {quoteLoading ? (
                <span className="text-gray-500 animate-pulse">Fetching...</span>
              ) : quote ? (
                <span>{quote}</span>
              ) : (
                <span className="text-gray-600">0</span>
              )}
            </div>
            <div className="flex items-center gap-2 bg-gray-700 rounded-xl px-3 py-2">
              <span className="text-white font-semibold">{toToken}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Exchange Rate */}
      {exchangeRate && (
        <div className="mt-3 px-1 flex justify-between text-sm text-gray-500">
          <span>{exchangeRate}</span>
          <span className="text-gray-600">Slippage: {activeSlippage}%</span>
        </div>
      )}

      {/* Quote Error */}
      {quoteError && (
        <p className="mt-2 text-sm text-red-400 text-center">{quoteError}</p>
      )}

      {/* Contract not deployed warning */}
      {isConnected && !contractAddress && (
        <p className="mt-2 text-sm text-yellow-400 text-center">
          Contract not deployed on this network yet
        </p>
      )}

      {/* Swap Button */}
      <div className="mt-3">
        {!isConnected ? (
          <ConnectButton.Custom>
            {({ openConnectModal }) => (
              <button
                onClick={openConnectModal}
                className="w-full bg-blue-600 hover:bg-blue-500 text-white font-semibold py-4 rounded-2xl text-lg transition-colors"
              >
                Connect Wallet
              </button>
            )}
          </ConnectButton.Custom>
        ) : (
          <button
            onClick={handleSwap}
            disabled={!canSwap || isTxPending}
            className={`w-full font-semibold py-4 rounded-2xl text-lg transition-colors ${
              canSwap && !isTxPending
                ? 'bg-blue-600 hover:bg-blue-500 text-white'
                : 'bg-gray-800 text-gray-500 cursor-not-allowed'
            }`}
          >
            {isTxPending ? 'Confirming...' : !inputAmount ? 'Enter an amount' : !quote ? 'Fetching quote...' : !contractAddress ? 'Not available' : 'Swap'}
          </button>
        )}
      </div>

      {/* Tx Success */}
      {txHash && isTxSuccess && (
        <div className="mt-4 p-3 bg-green-900/30 border border-green-700 rounded-xl text-center">
          <p className="text-green-400 font-medium mb-1">Swap successful! 🎉</p>
          <a
            href={`https://basescan.org/tx/${txHash}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-blue-400 hover:text-blue-300 break-all"
          >
            {txHash.slice(0, 20)}...{txHash.slice(-8)} ↗
          </a>
        </div>
      )}
    </div>
  )
}
