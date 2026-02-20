import { useState, useEffect, useRef } from 'react'
import { useChainId } from 'wagmi'
import { parseEther, parseUnits, formatUnits } from 'viem'
import { TOKENS, UNISWAP } from '../config'

export type SwapDirection = 'ETH_TO_USDC' | 'USDC_TO_ETH'

export function useSwapQuote(
  direction: SwapDirection,
  inputAmount: string,
) {
  const chainId = useChainId()
  const [quote, setQuote] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string>('')
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined)

  const usdcAddress = TOKENS.USDC.address[chainId as keyof typeof TOKENS.USDC.address]

  useEffect(() => {
    if (!inputAmount || parseFloat(inputAmount) === 0) {
      setQuote('')
      setError('')
      return
    }

    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(async () => {
      setLoading(true)
      setError('')
      try {
        // Use Uniswap QuoterV2 via eth_call simulation
        const amountIn =
          direction === 'ETH_TO_USDC'
            ? parseEther(inputAmount)
            : parseUnits(inputAmount, 6)

        const tokenIn = direction === 'ETH_TO_USDC' ? UNISWAP.WETH : usdcAddress
        const tokenOut = direction === 'ETH_TO_USDC' ? usdcAddress : UNISWAP.WETH

        const rpcUrl = chainId === 84532 ? 'https://sepolia.base.org' : 'https://mainnet.base.org'
        const result = await fetch(rpcUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jsonrpc: '2.0',
            method: 'eth_call',
            params: [
              {
                to: UNISWAP.quoterV2,
                data: encodeQuoteCall(tokenIn, tokenOut, amountIn, UNISWAP.poolFee),
              },
              'latest',
            ],
            id: 1,
          }),
        })

        const json = await result.json()
        if (json.error) throw new Error(json.error.message)

        const amountOut = BigInt(json.result.slice(0, 66))
        const formatted =
          direction === 'ETH_TO_USDC'
            ? formatUnits(amountOut, 6)
            : formatUnits(amountOut, 18)

        setQuote(parseFloat(formatted).toFixed(direction === 'ETH_TO_USDC' ? 2 : 6))
      } catch (e: any) {
        setError('Could not fetch quote')
        setQuote('')
      } finally {
        setLoading(false)
      }
    }, 500)

    return () => clearTimeout(debounceRef.current)
  }, [inputAmount, direction, chainId])

  return { quote, loading, error }
}

function encodeQuoteCall(
  tokenIn: `0x${string}`,
  tokenOut: `0x${string}`,
  amountIn: bigint,
  fee: number,
): string {
  // quoteExactInputSingle selector + encoded params tuple
  const selector = '0xc6a5026a'
  const pad = (hex: string, bytes = 32) => hex.replace('0x', '').padStart(bytes * 2, '0')

  return (
    selector +
    pad(tokenIn) +
    pad(tokenOut) +
    pad(amountIn.toString(16)) +
    pad(fee.toString(16)) +
    pad('0') // sqrtPriceLimitX96 = 0
  )
}
