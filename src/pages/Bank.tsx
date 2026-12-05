import React, { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import {
  ArrowUpRight,
  Copy,
  FileText,
  Lock,
  Receipt,
  Send,
} from 'lucide-react'
import { useOmni } from '../context/OmniContext'
import { safeFetchJson } from '../lib/safeFetch'
import type { BankInvoice, BankState, BankTransaction, LockupPosition } from '../types/omni'

type HistoryFilter = 'all' | 'sent' | 'received' | 'invoice'

const QUICK_RECIPIENTS = ['@budi', '@siti', '@mina', '@dewa', '@alex']

export const Bank: React.FC = () => {
  const { bankState, setBankState, notify } = useOmni()

  const [recipient, setRecipient] = useState('@budi')
  const [sendAmount, setSendAmount] = useState('')
  const [sendMemo, setSendMemo] = useState('')
  const [sending, setSending] = useState(false)

  const [invAmount, setInvAmount] = useState('')
  const [invDesc, setInvDesc] = useState('')
  const [creatingInv, setCreatingInv] = useState(false)
  const [activeInvoiceId, setActiveInvoiceId] = useState<string | null>(null)

  const [lockAmount, setLockAmount] = useState('')
  const [lockDuration, setLockDuration] = useState<3 | 6 | 12>(6)
  const [locking, setLocking] = useState(false)

  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>('all')

  const available = bankState?.availableBalance ?? 0
  const locked = bankState?.lockedBalance ?? 0
  const total = available + locked

  const apyByDuration: Record<3 | 6 | 12, number> = { 3: 6.5, 6: 9.8, 12: 14.2 }
  const activeInvoice =
    bankState?.invoices.find((inv) => inv.id === activeInvoiceId) || bankState?.invoices[0] || null

  const handleSendByUsername = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!recipient.trim()) return
    setSending(true)
    try {
      const res = await safeFetchJson<{ bankState: BankState; transaction: BankTransaction }>(
        '/api/bank/send',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            recipient:
              recipient.startsWith('@') || recipient.startsWith('G') ? recipient : `@${recipient}`,
            amount: Number(sendAmount),
            memo: sendMemo,
            network: 'mainnet',
          }),
        }
      )
      if (!res.ok || !res.data) {
        notify(res.error || 'Transfer failed', 'error')
        return
      }
      setBankState(res.data.bankState)
      setSendAmount('')
      setSendMemo('')
      notify(`Sent ${res.data.transaction.amount} Pi to ${res.data.transaction.counterparty}`)
    } finally {
      setSending(false)
    }
  }

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault()
    setCreatingInv(true)
    try {
      const res = await safeFetchJson<{ bankState: BankState; invoice: BankInvoice }>(
        '/api/bank/invoice',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ amount: Number(invAmount), description: invDesc }),
        }
      )
      if (!res.ok || !res.data) {
        notify(res.error || 'Invoice creation failed', 'error')
        return
      }
      setBankState(res.data.bankState)
      setActiveInvoiceId(res.data.invoice.id)
      setInvAmount('')
      setInvDesc('')
      notify(`Invoice ${res.data.invoice.id} created with QR payment link`)
    } finally {
      setCreatingInv(false)
    }
  }

  const handleLockup = async (e: React.FormEvent) => {
    e.preventDefault()
    setLocking(true)
    try {
      const res = await safeFetchJson<{ bankState: BankState; lockup: LockupPosition }>(
        '/api/bank/lockup',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ amount: Number(lockAmount), durationMonths: lockDuration }),
        }
      )
      if (!res.ok || !res.data) {
        notify(res.error || 'Lockup failed', 'error')
        return
      }
      setBankState(res.data.bankState)
      setLockAmount('')
      notify(
        `Locked ${res.data.lockup.amount} Pi for ${res.data.lockup.durationMonths} months at ${res.data.lockup.apy}% APY`
      )
    } finally {
      setLocking(false)
    }
  }

  const filteredTx = (bankState?.transactions || []).filter((t) =>
    historyFilter === 'all' ? true : t.type === historyFilter
  )

  return (
    <div className="space-y-6">
      {/* Header + 3 Balance Cards */}
      <section className="space-y-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Omni Bank
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Username transfers, QR payment invoices, and programmable lockup savings
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-5">
            <p className="text-xs text-slate-500 dark:text-slate-400">Available Balance</p>
            <p className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
              {available.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Pi
            </p>
            <p className="text-xs text-[#22d3ee] mt-1">Ready for instant transfer or escrow</p>
          </div>
          <div className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-5">
            <p className="text-xs text-slate-500 dark:text-slate-400">Locked Balance</p>
            <p className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
              {locked.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Pi
            </p>
            <p className="text-xs text-[#a855f7] mt-1">
              {bankState?.lockups.length || 0} active yield lockup positions
            </p>
          </div>
          <div className="rounded-2xl bg-gradient-to-br from-[#a855f7]/15 to-[#22d3ee]/10 border border-[#a855f7]/30 p-5">
            <p className="text-xs text-slate-600 dark:text-slate-300">Total Balance</p>
            <p className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
              {total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Pi
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              Account handle {bankState?.username || '@kosasih'}
            </p>
          </div>
        </div>
      </section>

      {/* Send by Username + Create Invoice */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Send by Username */}
        <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Send className="h-4 w-4 text-[#22d3ee]" />
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Send by Username
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {QUICK_RECIPIENTS.map((handle) => (
              <button
                key={handle}
                type="button"
                onClick={() => setRecipient(handle)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  recipient === handle
                    ? 'border-[#22d3ee] text-[#22d3ee] bg-[#22d3ee]/10'
                    : 'border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400'
                }`}
              >
                {handle}
              </button>
            ))}
          </div>

          <form onSubmit={handleSendByUsername} className="space-y-3.5">
            <div>
              <label className="block text-xs text-slate-500 mb-1">Recipient Username</label>
              <input
                type="text"
                required
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                placeholder="@kosasih"
                className="w-full h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-[#a855f7]"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-500 mb-1">Amount (Pi)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={sendAmount}
                  onChange={(e) => setSendAmount(e.target.value)}
                  placeholder="10.00"
                  className="w-full h-10 px-3 rounded-xl text-sm font-mono bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-[#a855f7]"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">Memo</label>
                <input
                  type="text"
                  value={sendMemo}
                  onChange={(e) => setSendMemo(e.target.value)}
                  placeholder="Coffee, invoice, etc."
                  className="w-full h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-[#a855f7]"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={sending}
              className="w-full h-10 rounded-xl text-sm font-semibold text-white omni-gradient-bg hover:opacity-95 flex items-center justify-center gap-2 cursor-pointer"
            >
              <ArrowUpRight className="h-4 w-4" />
              <span>{sending ? 'Sending...' : 'Send Instant Transfer'}</span>
            </button>
          </form>
        </section>

        {/* Create Invoice + QR */}
        <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Receipt className="h-4 w-4 text-[#a855f7]" />
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Create Payment Invoice
            </h2>
          </div>

          <form onSubmit={handleCreateInvoice} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="number"
              step="0.01"
              min="0.01"
              required
              value={invAmount}
              onChange={(e) => setInvAmount(e.target.value)}
              placeholder="Amount (Pi)"
              className="h-10 px-3 rounded-xl text-sm font-mono bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-[#a855f7]"
            />
            <input
              type="text"
              required
              value={invDesc}
              onChange={(e) => setInvDesc(e.target.value)}
              placeholder="Invoice description"
              className="sm:col-span-2 h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-[#a855f7]"
            />
            <button
              type="submit"
              disabled={creatingInv}
              className="sm:col-span-3 h-10 rounded-xl text-sm font-semibold bg-slate-900 dark:bg-[#232333] text-white hover:opacity-90 flex items-center justify-center gap-2 cursor-pointer"
            >
              <FileText className="h-4 w-4 text-[#22d3ee]" />
              <span>{creatingInv ? 'Generating...' : 'Generate Invoice Link & QR'}</span>
            </button>
          </form>

          {activeInvoice && (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 flex flex-col sm:flex-row items-center gap-4">
              <div className="p-2 rounded-xl bg-white shrink-0">
                <QRCodeSVG value={activeInvoice.paymentLink} size={88} />
              </div>
              <div className="min-w-0 flex-1 space-y-1.5 text-center sm:text-left">
                <p className="text-xs font-mono text-[#22d3ee]">
                  {activeInvoice.id} · {activeInvoice.amount} Pi · {activeInvoice.status}
                </p>
                <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                  {activeInvoice.description}
                </p>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono text-slate-500 truncate flex-1">
                    {activeInvoice.paymentLink}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(activeInvoice.paymentLink)
                      notify('Invoice link copied to clipboard.')
                    }}
                    className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-200 dark:bg-white/10 text-slate-800 dark:text-white flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Copy className="h-3 w-3" /> Copy
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Lockup Savings + Transaction History */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Lockup Savings */}
        <section className="lg:col-span-2 rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-5">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-[#a855f7]" />
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Lockup Savings
            </h2>
          </div>

          <form onSubmit={handleLockup} className="space-y-3">
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-[#0f0f19]">
              {([3, 6, 12] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setLockDuration(m)}
                  className={`py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                    lockDuration === m
                      ? 'bg-white dark:bg-[#232333] text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {m === 12 ? '1 Year' : `${m} Months`}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Simulated APY</span>
              <span className="font-mono font-semibold text-emerald-500">
                {apyByDuration[lockDuration]}% APY
              </span>
            </div>

            <div className="flex gap-2">
              <input
                type="number"
                step="1"
                min="1"
                required
                value={lockAmount}
                onChange={(e) => setLockAmount(e.target.value)}
                placeholder="Amount to lock (Pi)"
                className="flex-1 h-10 px-3 rounded-xl text-sm font-mono bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-[#a855f7]"
              />
              <button
                type="submit"
                disabled={locking}
                className="h-10 px-4 rounded-xl text-xs font-semibold text-white omni-gradient-bg whitespace-nowrap cursor-pointer"
              >
                {locking ? 'Locking...' : 'Lock Pi'}
              </button>
            </div>
          </form>

          <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-white/10">
            {(bankState?.lockups || []).map((pos) => (
              <div
                key={pos.id}
                className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 space-y-2"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                    {pos.amount} Pi · {pos.durationMonths}m
                  </span>
                  <span className="text-emerald-500 font-mono">+{pos.estimatedReward} Pi ({pos.apy}% APY)</span>
                </div>
                <div className="h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full omni-gradient-bg rounded-full"
                    style={{ width: `${pos.progressPct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                  <span>Progress {pos.progressPct}%</span>
                  <span>Unlocks {new Date(pos.unlockAt).toLocaleDateString()}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Transaction History */}
        <section className="lg:col-span-3 rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Transaction History
            </h2>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0f0f19]">
              {(['all', 'sent', 'received', 'invoice'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setHistoryFilter(f)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium capitalize cursor-pointer ${
                    historyFilter === f
                      ? 'bg-white dark:bg-[#232333] text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-white/5">
            {filteredTx.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No bank records match this filter.
              </div>
            ) : (
              filteredTx.map((tx) => (
                <div
                  key={tx.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                      {tx.type === 'sent'
                        ? `Sent to ${tx.counterparty}`
                        : tx.type === 'received'
                          ? `Received from ${tx.counterparty}`
                          : `Invoice · ${tx.counterpartyAddress}`}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {tx.memo} · {new Date(tx.timestamp).toLocaleString()}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={`text-sm font-mono font-semibold tabular-nums ${
                        tx.type === 'received'
                          ? 'text-emerald-500'
                          : tx.type === 'invoice'
                            ? 'text-[#a855f7]'
                            : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {tx.type === 'received' ? '+' : tx.type === 'sent' ? '-' : ''}
                      {tx.amount.toFixed(2)} Pi
                    </p>
                    <p className="text-[11px] text-slate-500">{tx.status}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
