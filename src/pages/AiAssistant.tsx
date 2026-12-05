import React, { useRef, useState } from 'react'
import {
  AlertTriangle,
  Bot,
  FileSearch,
  Info,
  Send,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react'
import { useOmni } from '../context/OmniContext'
import type { NormalizedTransaction } from '../types/omni'

type AiMode = 'chat' | 'explain-tx' | 'check-wallet' | 'price-insight'

interface ChatMessage {
  id: string
  role: 'user' | 'model'
  text: string
  isError?: boolean
  timestamp: string
}

interface WalletAuditResult {
  address: string
  trustScore: number
  riskLevel: string
  summary: string
  signals: string[]
}

const SUGGESTION_CHIPS = [
  'Is this wallet safe?',
  'Explain last transaction',
  'How to lockup?',
  'Market price insight',
]

const SAMPLE_WALLETS = [
  { label: '@kosasih', address: 'GCKOSASIH7XOMNIHUB88MAINNETVALIDATOR991A' },
  { label: '@budi', address: 'GBUDIPAY88MARKETPLACEESCROWNODE772B' },
  { label: '@siti', address: 'GSITINUR99COFFEEARTISANMERCHANT441C' },
]

export const AiAssistant: React.FC = () => {
  const { network, overview, session } = useOmni()
  const [mode, setMode] = useState<AiMode>('chat')

  // Chat state
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-msg',
      role: 'model',
      text: `Hello ${session.username}. I am OMNI AI, powered by Gemini. Ask me to explain Horizon transactions, audit a wallet for safety signals, explain lockup APY mechanics, or discuss market conditions.`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ])
  const [input, setInput] = useState('')
  const [chatLoading, setChatLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement | null>(null)

  // Explain Tx state
  const [txHash, setTxHash] = useState('')
  const [txExplanation, setTxExplanation] = useState<{
    explanation: string
    transaction?: NormalizedTransaction
  } | null>(null)
  const [txError, setTxError] = useState<string | null>(null)
  const [txLoading, setTxLoading] = useState(false)

  // Check Wallet state
  const [walletAddr, setWalletAddr] = useState(SAMPLE_WALLETS[0].address)
  const [walletAudit, setWalletAudit] = useState<WalletAuditResult | null>(null)
  const [walletError, setWalletError] = useState<string | null>(null)
  const [walletLoading, setWalletLoading] = useState(false)

  // Price insight state
  const [pricePrompt, setPricePrompt] = useState(
    'Analyze ecosystem utility, merchant escrow demand, and lockup supply dynamics.'
  )
  const [priceResult, setPriceResult] = useState<string | null>(null)
  const [priceError, setPriceError] = useState<string | null>(null)
  const [priceLoading, setPriceLoading] = useState(false)

  const sendChatMessage = async (rawText: string) => {
    const trimmed = rawText.trim()
    if (!trimmed || chatLoading) return

    // Route shortcut chips when helpful
    if (trimmed === 'Explain last transaction' && overview?.transactions?.[0]) {
      setMode('explain-tx')
      const latestHash = overview.transactions[0].hash
      setTxHash(latestHash)
      await handleExplainTx(latestHash)
      return
    }
    if (trimmed === 'Is this wallet safe?') {
      setMode('check-wallet')
      return
    }
    if (trimmed === 'Market price insight') {
      setMode('price-insight')
      return
    }

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }
    const nextHistory = messages
      .filter((m) => !m.isError)
      .slice(-8)
      .map((m) => ({ role: m.role, text: m.text }))

    setMessages((prev) => [...prev, userMsg])
    setInput('')
    setChatLoading(true)

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmed, history: nextHistory }),
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Gemini AI request failed.')
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `m-${Date.now()}`,
          role: 'model',
          text: data.reply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ])
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'model',
          text: err?.message || 'Unable to reach Gemini AI service.',
          isError: true,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ])
    } finally {
      setChatLoading(false)
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 60)
    }
  }

  const handleExplainTx = async (overrideHash?: string) => {
    const hashToQuery = (overrideHash ?? txHash).trim()
    if (!hashToQuery) return
    setTxLoading(true)
    setTxError(null)
    setTxExplanation(null)
    try {
      const res = await fetch('/api/ai/explain-tx', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hash: hashToQuery, network }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to explain transaction.')
      setTxExplanation(data)
    } catch (err: any) {
      setTxError(err?.message || 'Unable to analyze transaction.')
    } finally {
      setTxLoading(false)
    }
  }

  const handleCheckWallet = async (e?: React.FormEvent) => {
    e?.preventDefault()
    const addr = walletAddr.trim()
    if (!addr) return
    setWalletLoading(true)
    setWalletError(null)
    setWalletAudit(null)
    try {
      const res = await fetch('/api/ai/check-wallet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address: addr, network }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to audit wallet.')
      setWalletAudit(data)
    } catch (err: any) {
      setWalletError(err?.message || 'Wallet safety check failed.')
    } finally {
      setWalletLoading(false)
    }
  }

  const handlePriceInsight = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!pricePrompt.trim()) return
    setPriceLoading(true)
    setPriceError(null)
    setPriceResult(null)
    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Provide a balanced, objective ecosystem price & utility insight for: ${pricePrompt}. Explicitly conclude with "Not financial advice."`,
          history: [],
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to generate price insight.')
      setPriceResult(data.reply)
    } catch (err: any) {
      setPriceError(err?.message || 'Price insight request failed.')
    } finally {
      setPriceLoading(false)
    }
  }

  const tabs: Array<{ id: AiMode; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'chat', label: 'Ask Anything', icon: Bot },
    { id: 'explain-tx', label: 'Explain Transaction', icon: FileSearch },
    { id: 'check-wallet', label: 'Check Wallet Safety', icon: ShieldCheck },
    { id: 'price-insight', label: 'Price Insight', icon: TrendingUp },
  ]

  return (
    <div className="space-y-6">
      {/* Header + Mode Switcher */}
      <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#22d3ee]">Server-Side Gemini AI Intelligence</p>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            OMNI AI Assistant
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Explain transactions in plain language, detect suspicious wallet behavior, and explore ecosystem insights.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {tabs.map(({ id, label, icon: Icon }) => {
            const active = mode === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => setMode(id)}
                className={`h-9 px-3.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'omni-gradient-bg text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-[#0f0f19] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-white/10 hover:border-[#a855f7]/40'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            )
          })}
        </div>
      </section>

      {/* Security Reminder */}
      <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-[#16161f] border border-slate-200 dark:border-white/10 flex items-center gap-3 text-xs text-slate-600 dark:text-slate-400">
        <ShieldAlert className="h-4 w-4 text-[#22d3ee] shrink-0" />
        <span>Never share your passphrase with any AI or user. Omni Hub will never ask for it.</span>
      </div>

      {/* MODE 1: CHAT */}
      {mode === 'chat' && (
        <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 overflow-hidden flex flex-col min-h-[540px]">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Active Session · {network === 'mainnet' ? 'Mainnet' : 'Testnet'} Context
            </span>
            <div className="flex flex-wrap gap-2">
              {SUGGESTION_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => sendChatMessage(chip)}
                  className="px-3 py-1 rounded-lg text-xs font-medium bg-slate-100 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-[#22d3ee]/50 transition-colors cursor-pointer"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 p-5 space-y-4 overflow-y-auto max-h-[460px]">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-2xl rounded-2xl px-4 py-3 text-sm leading-relaxed space-y-1 ${
                    msg.role === 'user'
                      ? 'omni-gradient-bg text-white'
                      : msg.isError
                        ? 'bg-red-500/10 border border-red-500/30 text-red-700 dark:text-red-200'
                        : 'bg-slate-100 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-4 text-[11px] opacity-75">
                    <span className="font-semibold">
                      {msg.role === 'user' ? session.username : 'OMNI AI'}
                    </span>
                    <span className="tabular-nums">{msg.timestamp}</span>
                  </div>
                  <p className="whitespace-pre-wrap">{msg.text}</p>
                </div>
              </div>
            ))}

            {chatLoading && (
              <div className="flex justify-start">
                <div className="rounded-2xl px-4 py-3 bg-slate-100 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="inline-block h-2 w-2 rounded-full bg-[#a855f7] animate-bounce" />
                  <span className="inline-block h-2 w-2 rounded-full bg-[#22d3ee] animate-bounce [animation-delay:120ms]" />
                  <span className="inline-block h-2 w-2 rounded-full bg-[#a855f7] animate-bounce [animation-delay:240ms]" />
                  <span className="ml-1">Analyzing with Gemini...</span>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              sendChatMessage(input)
            }}
            className="p-4 border-t border-slate-200 dark:border-white/10 flex items-center gap-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about transactions, lockups, escrow rules, or wallet safety..."
              className="flex-1 h-11 px-4 rounded-xl text-sm bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-[#a855f7]"
            />
            <button
              type="submit"
              disabled={chatLoading || !input.trim()}
              className="h-11 px-5 rounded-xl text-sm font-semibold text-white omni-gradient-bg disabled:opacity-50 flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Send className="h-4 w-4" />
              <span>Send</span>
            </button>
          </form>
        </section>
      )}

      {/* MODE 2: EXPLAIN TRANSACTION */}
      {mode === 'explain-tx' && (
        <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Explain Transaction by Hash
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Fetches live Horizon transaction data ({network}) and asks Gemini AI to summarize operations and fees.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              handleExplainTx()
            }}
            className="flex flex-col sm:flex-row gap-3"
          >
            <input
              type="text"
              required
              value={txHash}
              onChange={(e) => setTxHash(e.target.value)}
              placeholder="Paste 64-character Horizon transaction hash..."
              className="flex-1 h-11 px-4 rounded-xl text-sm font-mono bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-[#a855f7]"
            />
            <button
              type="submit"
              disabled={txLoading}
              className="h-11 px-5 rounded-xl text-sm font-semibold text-white omni-gradient-bg disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {txLoading ? 'Analyzing...' : 'Explain Transaction'}
            </button>
          </form>

          {overview?.transactions?.length ? (
            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Quick-pick recent {network} transactions:
              </p>
              <div className="flex flex-wrap gap-2">
                {overview.transactions.slice(0, 4).map((tx) => (
                  <button
                    key={tx.hash}
                    type="button"
                    onClick={() => {
                      setTxHash(tx.hash)
                      handleExplainTx(tx.hash)
                    }}
                    className="px-3 py-1.5 rounded-lg text-xs font-mono bg-slate-100 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-[#22d3ee]/50 cursor-pointer"
                  >
                    {tx.hash.slice(0, 12)}... ({tx.amount} {tx.assetCode})
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {txError && (
            <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-600 dark:text-red-300 flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{txError}</span>
            </div>
          )}

          {txExplanation && (
            <div className="p-5 rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-[#a855f7]/30 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#22d3ee]">Gemini AI Breakdown</span>
                {txExplanation.transaction && (
                  <span className="text-xs font-mono text-slate-500 tabular-nums">
                    Ledger #{txExplanation.transaction.ledger.toLocaleString()}
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                {txExplanation.explanation}
              </p>
            </div>
          )}
        </section>
      )}

      {/* MODE 3: CHECK WALLET SAFETY */}
      {mode === 'check-wallet' && (
        <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Wallet Safety & Scam Audit
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Combines Horizon balance/activity inspection with structured Gemini risk scoring (0–100).
            </p>
          </div>

          <form onSubmit={handleCheckWallet} className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              required
              value={walletAddr}
              onChange={(e) => setWalletAddr(e.target.value)}
              placeholder="Enter G... Stellar/Pi public wallet address"
              className="flex-1 h-11 px-4 rounded-xl text-sm font-mono bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-[#a855f7]"
            />
            <button
              type="submit"
              disabled={walletLoading}
              className="h-11 px-5 rounded-xl text-sm font-semibold text-white omni-gradient-bg disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {walletLoading ? 'Auditing...' : 'Run Safety Audit'}
            </button>
          </form>

          <div className="flex flex-wrap gap-2">
            {SAMPLE_WALLETS.map((w) => (
              <button
                key={w.address}
                type="button"
                onClick={() => setWalletAddr(w.address)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-[#22d3ee]/50 cursor-pointer"
              >
                {w.label}
              </button>
            ))}
          </div>

          {walletError && (
            <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-600 dark:text-red-300 flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{walletError}</span>
            </div>
          )}

          {walletAudit && (
            <div className="p-5 rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-500 font-mono break-all">{walletAudit.address}</p>
                  <p className="font-display text-xl font-bold text-slate-900 dark:text-white mt-1">
                    {walletAudit.riskLevel}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-500">Trust Score</p>
                  <p
                    className={`font-display text-3xl font-bold tabular-nums ${
                      walletAudit.trustScore >= 75
                        ? 'text-emerald-500'
                        : walletAudit.trustScore >= 45
                          ? 'text-amber-500'
                          : 'text-red-500'
                    }`}
                  >
                    {walletAudit.trustScore}/100
                  </p>
                </div>
              </div>

              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {walletAudit.summary}
              </p>

              <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                {walletAudit.signals?.map((sig, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#22d3ee] shrink-0 mt-0.5" />
                    <span>{sig}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* MODE 4: PRICE INSIGHT */}
      {mode === 'price-insight' && (
        <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-5">
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3 text-xs text-amber-800 dark:text-amber-200">
            <Info className="h-4 w-4 shrink-0 mt-0.5 text-amber-500" />
            <span>
              <strong>Not financial advice:</strong> Ecosystem commentary generated by Gemini AI is for informational and educational analysis only. Always perform independent research.
            </span>
          </div>

          <form onSubmit={handlePriceInsight} className="space-y-3">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Market & Utility Prompt
            </label>
            <textarea
              rows={3}
              value={pricePrompt}
              onChange={(e) => setPricePrompt(e.target.value)}
              className="w-full p-3.5 rounded-xl text-sm bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-[#a855f7]"
            />
            <button
              type="submit"
              disabled={priceLoading}
              className="h-10 px-5 rounded-xl text-sm font-semibold text-white omni-gradient-bg disabled:opacity-50 cursor-pointer"
            >
              {priceLoading ? 'Generating Insight...' : 'Generate Ecosystem Insight'}
            </button>
          </form>

          {priceError && (
            <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-600 dark:text-red-300 flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{priceError}</span>
            </div>
          )}

          {priceResult && (
            <div className="p-5 rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 space-y-3">
              <p className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                {priceResult}
              </p>
              <p className="text-xs font-semibold text-amber-500">Not financial advice.</p>
            </div>
          )}
        </section>
      )}
    </div>
  )
}
