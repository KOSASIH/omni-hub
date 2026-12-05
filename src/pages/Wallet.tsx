import React, { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { Copy, Eye, EyeOff, Send, ShieldAlert } from 'lucide-react'
import { useOmni } from '../context/OmniContext'
import { TRANSLATIONS } from '../data/i18n'
import { safeFetchJson } from '../lib/safeFetch'
import type { BankState, NetworkId } from '../types/omni'

export const Wallet: React.FC = () => {
  const { bankState, setBankState, session, settings, notify } = useOmni()
  const t = TRANSLATIONS[settings.language]

  const [sendNet, setSendNet] = useState<NetworkId>('mainnet')
  const [toAddr, setToAddr] = useState('')
  const [amount, setAmount] = useState('')
  const [memo, setMemo] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [showKeyPreview, setShowKeyPreview] = useState(false)

  const mainnetBal = bankState?.availableBalance ?? 1428.5
  const testnetBal = bankState?.testnetBalance ?? 3840.25
  const lockedBal = bankState?.lockedBalance ?? 650.0

  const handleWalletSend = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = toAddr.trim()
    const isValidG = /^G[A-Z2-7]{20,60}$/i.test(trimmed)
    const isValidHandle = /^@[a-z0-9_]{2,30}$/i.test(trimmed)
    if (!isValidG && !isValidHandle) {
      notify('Enter a valid G... public address or @username.', 'error')
      return
    }
    const numAmt = Number(amount)
    if (!Number.isFinite(numAmt) || numAmt <= 0) {
      notify('Amount must be greater than zero.', 'error')
      return
    }
    setSubmitting(true)
    try {
      const res = await safeFetchJson<{ bankState: BankState }>('/api/bank/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipient: trimmed,
          amount: numAmt,
          memo,
          network: sendNet,
        }),
      })
      if (!res.ok || !res.data) {
        notify(res.error || 'Transfer failed', 'error')
        return
      }
      setBankState(res.data.bankState)
      setToAddr('')
      setAmount('')
      setMemo('')
      notify(`Broadcast ${numAmt} Pi on ${sendNet === 'mainnet' ? 'Mainnet' : 'Testnet'}`)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Omni Wallet
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Unified Mainnet, Testnet, and Lockup balance view with QR Receive & validated Send
        </p>
      </div>

      {/* Mandatory Security Warning Banner */}
      <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/35 flex items-start gap-3 text-sm text-amber-800 dark:text-amber-200">
        <ShieldAlert className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold">{t.securityWarning}</p>
          <p className="text-xs text-amber-700/80 dark:text-amber-200/75 mt-0.5">
            Always verify the recipient address and Horizon network before signing transfers.
          </p>
        </div>
      </div>

      {/* Unified Balances */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-5">
          <p className="text-xs text-slate-500">Mainnet Balance</p>
          <p className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
            {mainnetBal.toLocaleString(undefined, { minimumFractionDigits: 2 })} Pi
          </p>
          <p className="text-xs text-[#22d3ee] mt-1">Spendable Mainnet liquidity</p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-5">
          <p className="text-xs text-slate-500">Testnet Balance</p>
          <p className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
            {testnetBal.toLocaleString(undefined, { minimumFractionDigits: 2 })} Pi
          </p>
          <p className="text-xs text-slate-500 mt-1">Developer & sandbox testing</p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-5">
          <p className="text-xs text-slate-500">Locked Balance</p>
          <p className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
            {lockedBal.toLocaleString(undefined, { minimumFractionDigits: 2 })} Pi
          </p>
          <p className="text-xs text-[#a855f7] mt-1">Staked in Lockup & Escrow</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Receive & QR */}
        <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-5">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Receive Assets
          </h2>

          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="p-3 rounded-2xl bg-white border border-slate-200 shrink-0">
              <QRCodeSVG value={session.walletAddress} size={140} />
            </div>

            <div className="space-y-3 flex-1 min-w-0 w-full">
              <div>
                <p className="text-xs text-slate-500">Public Wallet Address</p>
                <p className="font-mono text-xs break-all text-slate-900 dark:text-slate-100 mt-1 p-3 rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10">
                  {session.walletAddress}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(session.walletAddress)
                  notify('Wallet address copied to clipboard.')
                }}
                className="h-10 px-4 rounded-xl text-xs font-semibold text-white omni-gradient-bg inline-flex items-center gap-2 cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Copy Address</span>
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-white/10 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Private Key / Passphrase Protection
              </span>
              <button
                type="button"
                onClick={() => setShowKeyPreview((v) => !v)}
                className="text-xs text-[#a855f7] dark:text-[#22d3ee] flex items-center gap-1 cursor-pointer"
              >
                {showKeyPreview ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                <span>{showKeyPreview ? 'Hide Warning' : 'View Security Policy'}</span>
              </button>
            </div>
            {showKeyPreview && (
              <p className="text-xs p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 leading-relaxed">
                Non-custodial guard active: Private keys and 24-word passphrases are never persisted by OMNI HUB. Never enter or share your passphrase with any third party.
              </p>
            )}
          </div>
        </section>

        {/* Send Form */}
        <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Send Transaction
            </h2>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0f0f19]">
              {(['mainnet', 'testnet'] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setSendNet(n)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize cursor-pointer ${
                    sendNet === n
                      ? 'bg-white dark:bg-[#232333] text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleWalletSend} className="space-y-4">
            <div>
              <label className="block text-xs text-slate-500 mb-1">
                Recipient Address (G...) or @username
              </label>
              <input
                type="text"
                required
                value={toAddr}
                onChange={(e) => setToAddr(e.target.value)}
                placeholder="G... or @budi"
                className="w-full h-10 px-3 rounded-xl text-sm font-mono bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-[#a855f7]"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-500 mb-1">Amount (Pi)</label>
              <input
                type="number"
                step="0.0001"
                min="0.0001"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full h-10 px-3 rounded-xl text-sm font-mono bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-[#a855f7]"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-500 mb-1">Memo (Optional)</label>
              <input
                type="text"
                maxLength={28}
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                placeholder="Max 28 bytes"
                className="w-full h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-[#a855f7]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 rounded-xl text-sm font-semibold text-white omni-gradient-bg hover:opacity-95 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Send className="h-4 w-4" />
              <span>{submitting ? 'Submitting...' : `Send on ${sendNet === 'mainnet' ? 'Mainnet' : 'Testnet'}`}</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  )
}
