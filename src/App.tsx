import { ConnectButton } from '@rainbow-me/rainbowkit'
import SwapCard from './components/SwapCard'

export default function App() {
  return (
    <div className="min-h-screen bg-gray-950 text-white">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-4 border-b border-gray-800">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center font-bold text-sm">B</div>
          <span className="font-semibold text-lg">BaseSwap</span>
        </div>
        <ConnectButton />
      </nav>

      {/* Main */}
      <main className="flex items-start justify-center pt-16 px-4 pb-16">
        <SwapCard />
      </main>
    </div>
  )
}
