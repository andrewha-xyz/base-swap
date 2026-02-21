import { ConnectButton } from '@rainbow-me/rainbowkit'
import SwapCard from './components/SwapCard'

export default function App() {
  return (
    <div className="min-h-screen" style={{ background: '#E8624A' }}>
      {/* Nav - minimal, cream text */}
      <nav className="flex items-center justify-between px-6 py-5">
        <div className="flex items-center gap-3">
          {/* Her-style infinity/loop icon */}
          <svg width="32" height="20" viewBox="0 0 32 20" fill="none" stroke="#FFF5EB" strokeWidth="1.5">
            <path d="M8 10c0-3.3 2.7-6 6-6s6 2.7 6 6-2.7 6-6 6" strokeLinecap="round"/>
            <path d="M24 10c0 3.3-2.7 6-6 6s-6-2.7-6-6 2.7-6 6-6" strokeLinecap="round"/>
          </svg>
          <span className="font-light text-lg tracking-wide" style={{ color: '#FFF5EB' }}>swap</span>
        </div>
        <ConnectButton.Custom>
          {({ account, chain, openAccountModal, openChainModal, openConnectModal, mounted }) => {
            const connected = mounted && account && chain
            return (
              <button
                onClick={connected ? openAccountModal : openConnectModal}
                className="px-4 py-2 rounded-full font-light text-sm tracking-wide border transition-all hover:bg-white/10"
                style={{ 
                  color: '#FFF5EB', 
                  borderColor: 'rgba(255,245,235,0.4)',
                }}
              >
                {connected ? account.displayName : 'connect'}
              </button>
            )
          }}
        </ConnectButton.Custom>
      </nav>

      {/* Main */}
      <main className="flex items-start justify-center pt-12 px-4 pb-16">
        <SwapCard />
      </main>
    </div>
  )
}
