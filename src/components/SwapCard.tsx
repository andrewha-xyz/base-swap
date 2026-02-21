import { useState } from 'react'
import { useAccount, useChainId, useBalance, useWriteContract, useWaitForTransactionReceipt } from 'wagmi'
import { parseEther, parseUnits, formatEther, formatUnits } from 'viem'
import { type SwapDirection, useSwapQuote } from '../hooks/useSwapQuote'
import { CONTRACTS, TOKENS, SLIPPAGE_OPTIONS, DEFAULT_SLIPPAGE } from '../config'

const cream = '#FFF5EB'
const creamMuted = 'rgba(255,245,235,0.6)'
const creamFaint = 'rgba(255,245,235,0.15)'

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
] as const

export default function SwapCard() {
  const { address, isConnected } = useAccount()
  const chainId = useChainId()
  const [direction, setDirection] = useState<SwapDirection>('ETH_TO_USDC')
  const [inputAmount, setInputAmount] = useState('')
  const [slippage, setSlippage] = useState(DEFAULT_SLIPPAGE)
  const [showSlippage, setShowSlippage] = useState(false)
  const [txHash, setTxHash] = useState<`0x${string}` | null>(null)

  const usdcAddress = TOKENS.USDC.address[chainId as keyof typeof TOKENS.USDC.address]
  const contractAddress = CONTRACTS[chainId as keyof typeof CONTRACTS]?.simpleSwap

  const { data: ethBalance } = useBalance({ address })
  const { data: usdcBalance } = useBalance({ address, token: usdcAddress })

  const { quote, loading: quoteLoading } = useSwapQuote(direction, inputAmount)

  const { writeContractAsync } = useWriteContract()
  const { isLoading: isTxPending, isSuccess: isTxSuccess } = useWaitForTransactionReceipt({
    hash: txHash ?? undefined,
  })

  const fromToken = direction === 'ETH_TO_USDC' ? 'ETH' : 'USDC'
  const toToken = direction === 'ETH_TO_USDC' ? 'USDC' : 'ETH'
  const fromBalance = direction === 'ETH_TO_USDC' ? ethBalance : usdcBalance

  const handleFlip = () => {
    setDirection(d => d === 'ETH_TO_USDC' ? 'USDC_TO_ETH' : 'ETH_TO_USDC')
    setInputAmount('')
  }

  const handleMax = () => {
    if (!fromBalance) return
    const val = direction === 'ETH_TO_USDC'
      ? parseFloat(formatEther(fromBalance.value - parseEther('0.001'))).toFixed(6)
      : parseFloat(formatUnits(fromBalance.value, 6)).toFixed(2)
    setInputAmount(String(Math.max(0, parseFloat(val))))
  }

  const handleSwap = async () => {
    if (!address || !contractAddress || !inputAmount || !quote) return

    try {
      const quoteValue = parseFloat(quote)
      const minOut = quoteValue * (1 - slippage / 100)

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

  return (
    <div className="w-full max-w-sm mx-auto px-4">
      {/* Slippage toggle */}
      <div className="flex justify-end mb-6">
        <button
          onClick={() => setShowSlippage(!showSlippage)}
          className="text-sm font-light tracking-wide opacity-60 hover:opacity-100"
          style={{ color: cream }}
        >
          {slippage}% slippage
        </button>
      </div>

      {/* Slippage Settings */}
      {showSlippage && (
        <div className="mb-8 flex justify-center gap-3">
          {SLIPPAGE_OPTIONS.map(opt => (
            <button
              key={opt}
              onClick={() => setSlippage(opt)}
              className="w-12 h-12 rounded-full font-light text-sm transition-all"
              style={{
                color: cream,
                background: slippage === opt ? creamFaint : 'transparent',
                border: `1px solid ${slippage === opt ? cream : creamMuted}`,
              }}
            >
              {opt}%
            </button>
          ))}
        </div>
      )}

      {/* From Token */}
      <div className="mb-2">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-light tracking-widest uppercase opacity-60" style={{ color: cream }}>
            sell
          </span>
          {fromBalance && (
            <button
              onClick={handleMax}
              className="text-xs font-light opacity-60 hover:opacity-100"
              style={{ color: cream }}
            >
              {direction === 'ETH_TO_USDC'
                ? parseFloat(formatEther(fromBalance.value)).toFixed(4)
                : parseFloat(formatUnits(fromBalance.value, 6)).toFixed(2)
              } available
            </button>
          )}
        </div>
        <div 
          className="flex items-center rounded-2xl px-5 py-4"
          style={{ background: creamFaint, border: `1px solid ${creamMuted}` }}
        >
          <input
            type="number"
            placeholder="0"
            value={inputAmount}
            onChange={e => setInputAmount(e.target.value)}
            className="flex-1 min-w-0 bg-transparent text-3xl font-light tracking-tight outline-none placeholder-white/30"
            style={{ color: cream }}
          />
          <span className="flex-shrink-0 text-lg font-light ml-4 opacity-80" style={{ color: cream }}>
            {fromToken}
          </span>
        </div>
      </div>

      {/* Flip Button - Her-style minimal */}
      <div className="flex justify-center my-4">
        <button
          onClick={handleFlip}
          className="w-10 h-10 rounded-full flex items-center justify-center transition-all hover:scale-110"
          style={{ border: `1px solid ${creamMuted}` }}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke={cream} strokeWidth="1.5">
            <path d="M8 2v12M4 10l4 4 4-4" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      </div>

      {/* To Token */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-light tracking-widest uppercase opacity-60" style={{ color: cream }}>
            buy
          </span>
        </div>
        <div 
          className="flex items-center rounded-2xl px-5 py-4"
          style={{ background: creamFaint, border: `1px solid ${creamMuted}` }}
        >
          <div className="flex-1 min-w-0 text-3xl font-light tracking-tight" style={{ color: cream }}>
            {quoteLoading ? (
              <span className="opacity-40">...</span>
            ) : quote ? (
              <span>{quote}</span>
            ) : (
              <span className="opacity-30">0</span>
            )}
          </div>
          <span className="flex-shrink-0 text-lg font-light ml-4 opacity-80" style={{ color: cream }}>
            {toToken}
          </span>
        </div>
      </div>

      {/* Swap Button */}
      <button
        onClick={isConnected ? handleSwap : undefined}
        disabled={isConnected && (!canSwap || isTxPending)}
        className="w-full py-4 rounded-full font-light text-lg tracking-wide transition-all"
        style={{
          background: isConnected && canSwap && !isTxPending ? cream : 'transparent',
          color: isConnected && canSwap && !isTxPending ? '#E8624A' : cream,
          border: `1px solid ${cream}`,
          opacity: isConnected && !canSwap && !isTxPending ? 0.4 : 1,
        }}
      >
        {!isConnected ? 'connect wallet' : isTxPending ? 'confirming...' : !inputAmount ? 'enter amount' : 'swap'}
      </button>

      {/* Tx Success */}
      {txHash && isTxSuccess && (
        <div className="mt-6 text-center">
          <p className="font-light mb-2" style={{ color: cream }}>done ✓</p>
          <a
            href={`https://basescan.org/tx/${txHash}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-light opacity-60 hover:opacity-100 underline"
            style={{ color: cream }}
          >
            view on basescan
          </a>
        </div>
      )}
    </div>
  )
}
