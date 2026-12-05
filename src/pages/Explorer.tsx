import React, { useEffect, useState } from 'react'
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  Search,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useOmni } from '../context/OmniContext'
import type {
  AccountDetailData,
  NormalizedLedger,
  NormalizedOperation,
  NormalizedTransaction,
} from '../types/omni'

type ExplorerTab = 'overview' | 'transaction' | 'account' | 'tables'
type TableKind = 'transactions' | 'ledgers' | 'operations'

export const Explorer: React.FC = () => {
  const {
    network,
    overview,
    selectedTxHash,
    selectedAccountId,
    openTxInExplorer,
    openAccountInExplorer,
    notify,
  } = useOmni()

  const [tab, setTab] = useState<ExplorerTab>('overview')
  const [query, setQuery] = useState('')
  const [txDetail, setTxDetail] = useState<{
    transaction: NormalizedTransaction
    operations: NormalizedOperation[]
  } | null>(null)
  const [accountDetail, setAccountDetail] = useState<AccountDetailData | null>(null)
  const [loadingDetail, setLoadingDetail] = useState(false)

  // AI Integration inside Explorer
  const [aiTxExplanation, setAiTxExplanation] = useState<string | null>(null)
  const [aiExplaining, setAiExplaining] = useState(false)
  const [aiSafetyResult, setAiSafetyResult] = useState<{
    trustScore: number
    riskLevel: string
    summary: string
    signals: string[]
  } | null>(null)
  const [aiCheckingWallet, setAiCheckingWallet] = useState(false)

  // Paginated Tables State
  const [tableKind, setTableKind] = useState<TableKind>('transactions')
  const [tableRecords, setTableRecords] = useState<any[]>([])
  const [nextCursor, setNextCursor] = useState('')
  const [loadingTable, setLoadingTable] = useState(false)

  useEffect(() => {
    if (selectedTxHash) {
      loadTransaction(selectedTxHash)
    }
  }, [selectedTxHash, network])

  useEffect(() => {
    if (selectedAccountId) {
      loadAccount(selectedAccountId)
    }
  }, [selectedAccountId, network])

  useEffect(() => {
    if (tab === 'tables') {
      loadPaginatedTable(tableKind, '')
    }
  }, [tab, tableKind, network])

  const loadTransaction = async (hash: string) => {
    setLoadingDetail(true)
    setAiTxExplanation(null)
    setTab('transaction')
    try {
      const res = await fetch(`/api/horizon/tx/${encodeURIComponent(hash)}?network=${network}`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Transaction not found')
      setTxDetail(data)
    } catch (err: any) {
      notify(err.message || 'Unable to fetch transaction.', 'error')
    } finally {
      setLoadingDetail(false)
    }
  }

  const loadAccount = async (address: string) => {
    setLoadingDetail(true)
    setAiSafetyResult(null)
    setTab('account')
    try {
      const res = await fetch(`/api/horizon/account/${encodeURIComponent(address)}?network=${network}`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Account not found')
      setAccountDetail(data)
    } catch (err: any) {
      notify(err.message || 'Unable to fetch account.', 'error')
    } finally {
      setLoadingDetail(false)
    }
  }

  const loadPaginatedTable = async (kind: TableKind, cursor: string) => {
    setLoadingTable(true)
    try {
      const res = await fetch(
        `/api/horizon/list/${kind}?network=${network}&limit=12&cursor=${encodeURIComponent(cursor)}`
      )
      const data = await res.json()
      if (res.ok) {
        setTableRecords(data.records || [])
        setNextCursor(data.nextCursor || '')
      } else if (overview) {
        setTableRecords(overview[kind] || [])
        setNextCursor('')
      }
    } catch {
      if (overview) setTableRecords(overview[kind] || [])
    } finally {
      setLoadingTable(false)
    }
  }

  const handleExplorerSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    const q = query.trim()
    if (!q) return
    try {
      const res = await fetch(`/api/horizon/search?q=${encodeURIComponent(q)}&network=${network}`)
      const data = await res.json()
      if (!res.ok) {
        notify(data.error || 'Invalid address, hash, or username.', 'error')
        return
      }
      if (data.kind === 'tx') openTxInExplorer(data.value)
      else openAccountInExplorer(data.value)
    } catch {
      notify('Search error.', 'error')
    }
  }

  const handleExplainWithGemini = async () => {
    if (!txDetail) return
    setAiExplaining(true)
    try {
      const res = await fetch('/api/ai/explain-tx', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hash: txDetail.transaction.hash, network }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Gemini request failed')
      setAiTxExplanation(data.explanation)
    } catch (err: any) {
      notify(err.message, 'error')
    } finally {
      setAiExplaining(false)
    }
  }

  const handleAuditWithGemini = async () => {
    if (!accountDetail) return
    setAiCheckingWallet(true)
    try {
      const res = await fetch('/api/ai/check-wallet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address: accountDetail.id, network }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Gemini audit failed')
      setAiSafetyResult(data)
    } catch (err: any) {
      notify(err.message, 'error')
    } finally {
      setAiCheckingWallet(false)
    }
  }

  const sampleTx = overview?.transactions[0]?.hash
  const sampleAcc = overview?.transactions[0]?.sourceAccount || 'GCKOSASIH7XOMNIHUB88MAINNETVALIDATOR991A'

  return (
    <div className="space-y-6">
      {/* Search & Mode Controls */}
      <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              Omni Explorer
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Live {network === 'mainnet' ? 'Mainnet' : 'Testnet'} Horizon intelligence · Human-language transaction translator & AI risk scoring
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 self-start">
            {(
              [
                ['overview', 'Analytics'],
                ['tables', 'Ledgers & Tables'],
                ['transaction', 'TX Detail'],
                ['account', 'Account Audit'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  tab === id
                    ? 'bg-white dark:bg-[#232333] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleExplorerSearch} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-3.5 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Paste wallet address (G...), 64-char transaction hash, or @username"
              className="w-full h-11 pl-10 pr-4 rounded-xl text-sm bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white font-mono focus:outline-none focus:border-[#a855f7]"
            />
          </div>
          <button
            type="submit"
            className="h-11 px-5 rounded-xl text-sm font-semibold text-white omni-gradient-bg hover:opacity-95 whitespace-nowrap cursor-pointer"
          >
            Inspect Ledger
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
          <span>Quick test:</span>
          {sampleTx && (
            <button
              type="button"
              onClick={() => openTxInExplorer(sampleTx)}
              className="text-[#a855f7] dark:text-[#22d3ee] hover:underline font-mono cursor-pointer"
            >
              Latest TX ({sampleTx.slice(0, 10)}...)
            </button>
          )}
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => openAccountInExplorer(sampleAcc)}
            className="text-[#a855f7] dark:text-[#22d3ee] hover:underline font-mono cursor-pointer"
          >
            Active Account ({sampleAcc.slice(0, 8)}...)
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => openAccountInExplorer('GCKOSASIH7XOMNIHUB88MAINNETVALIDATOR991A')}
            className="text-[#a855f7] dark:text-[#22d3ee] hover:underline cursor-pointer"
          >
            @kosasih
          </button>
        </div>
      </section>

      {/* TAB 1: ANALYTICS & HUMAN FEED */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-5 space-y-4">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Transactions per Hour
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  12-hour Horizon throughput & operation density
                </p>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={overview?.txPerHourSeries || []}>
                    <defs>
                      <linearGradient id="txAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#a855f7" stopOpacity={0.38} />
                        <stop offset="95%" stopColor="#22d3ee" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                    <XAxis dataKey="hour" stroke="#64748b" fontSize={11} />
                    <YAxis stroke="#64748b" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#16161f',
                        border: '1px solid rgba(255,255,255,0.12)',
                        borderRadius: '12px',
                        color: '#f8fafc',
                        fontSize: '12px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="transactions"
                      stroke="#22d3ee"
                      strokeWidth={2}
                      fill="url(#txAreaGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-5 space-y-4">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  New Accounts per Day
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Daily Pioneer wallet activations across the past 7 days
                </p>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={overview?.newAccountsSeries || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                    <XAxis dataKey="day" stroke="#64748b" fontSize={11} />
                    <YAxis stroke="#64748b" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#16161f',
                        border: '1px solid rgba(255,255,255,0.12)',
                        borderRadius: '12px',
                        color: '#f8fafc',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="accounts" fill="#a855f7" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Human-Language Transaction Stream
              </h2>
              <button
                type="button"
                onClick={() => setTab('tables')}
                className="text-xs font-medium text-[#22d3ee] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <span>View All Ledgers & Operations</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-white/5">
              {(overview?.transactions || []).map((tx) => (
                <button
                  key={tx.id}
                  type="button"
                  onClick={() => openTxInExplorer(tx.hash)}
                  className="w-full text-left px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-white/[0.03] flex flex-col sm:flex-row sm:items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="space-y-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                      {tx.humanSentence}
                    </p>
                    <p className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate">
                      {tx.hash.slice(0, 18)}... · Fee {tx.feeCharged} Pi · {tx.operationCount} ops
                    </p>
                  </div>
                  <span className="text-sm font-mono font-semibold text-[#22d3ee] tabular-nums shrink-0">
                    {tx.amount} Pi
                  </span>
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: PAGINATED TABLES */}
      {tab === 'tables' && (
        <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0f0f19]">
              {(
                [
                  ['transactions', 'Latest Transactions'],
                  ['ledgers', 'Latest Ledgers'],
                  ['operations', 'Latest Operations'],
                ] as const
              ).map(([kind, label]) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => setTableKind(kind)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                    tableKind === kind
                      ? 'bg-white dark:bg-[#232333] text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => loadPaginatedTable(tableKind, '')}
                className="px-3 py-1.5 rounded-lg text-xs border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                First Page
              </button>
              {nextCursor && (
                <button
                  type="button"
                  onClick={() => loadPaginatedTable(tableKind, nextCursor)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium text-white omni-gradient-bg cursor-pointer"
                >
                  Next Page
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            {loadingTable ? (
              <div className="p-8 text-center text-sm text-slate-500">Loading Horizon records...</div>
            ) : tableKind === 'transactions' ? (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 dark:border-white/10 text-slate-500">
                  <tr>
                    <th className="py-3 px-4 font-medium">Hash</th>
                    <th className="py-3 px-4 font-medium">Human Summary</th>
                    <th className="py-3 px-4 font-medium text-right">Ledger</th>
                    <th className="py-3 px-4 font-medium text-right">Fee</th>
                    <th className="py-3 px-4 font-medium text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-white/5">
                  {(tableRecords as NormalizedTransaction[]).map((tx) => (
                    <tr
                      key={tx.id}
                      onClick={() => openTxInExplorer(tx.hash)}
                      className="hover:bg-slate-50 dark:hover:bg-white/[0.03] cursor-pointer"
                    >
                      <td className="py-3 px-4 font-mono text-[#22d3ee]">
                        {tx.hash.slice(0, 12)}...
                      </td>
                      <td className="py-3 px-4 text-slate-900 dark:text-slate-100 max-w-md truncate">
                        {tx.humanSentence}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {tx.ledger.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {tx.feeCharged} Pi
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span className={tx.successful ? 'text-emerald-500' : 'text-red-400'}>
                          {tx.successful ? 'Success' : 'Failed'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : tableKind === 'ledgers' ? (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 dark:border-white/10 text-slate-500">
                  <tr>
                    <th className="py-3 px-4 font-medium">Sequence</th>
                    <th className="py-3 px-4 font-medium text-right">Successful TX</th>
                    <th className="py-3 px-4 font-medium text-right">Failed TX</th>
                    <th className="py-3 px-4 font-medium text-right">Operations</th>
                    <th className="py-3 px-4 font-medium text-right">Closed At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-white/5">
                  {(tableRecords as NormalizedLedger[]).map((l) => (
                    <tr key={l.id} className="hover:bg-slate-50 dark:hover:bg-white/[0.03]">
                      <td className="py-3 px-4 font-mono font-semibold text-[#22d3ee] tabular-nums">
                        #{l.sequence.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {l.successfulTransactionCount}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-400">
                        {l.failedTransactionCount}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {l.operationCount}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums text-slate-500">
                        {new Date(l.closedAt).toLocaleTimeString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 dark:border-white/10 text-slate-500">
                  <tr>
                    <th className="py-3 px-4 font-medium">Type</th>
                    <th className="py-3 px-4 font-medium">Summary</th>
                    <th className="py-3 px-4 font-medium text-right">TX Hash</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-white/5">
                  {(tableRecords as NormalizedOperation[]).map((op) => (
                    <tr
                      key={op.id}
                      onClick={() => op.transactionHash && openTxInExplorer(op.transactionHash)}
                      className="hover:bg-slate-50 dark:hover:bg-white/[0.03] cursor-pointer"
                    >
                      <td className="py-3 px-4 font-mono text-[#a855f7]">{op.type}</td>
                      <td className="py-3 px-4 text-slate-900 dark:text-slate-100">
                        {op.humanSummary}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-[#22d3ee]">
                        {op.transactionHash ? `${op.transactionHash.slice(0, 12)}...` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      )}

      {/* TAB 3: TRANSACTION DETAIL */}
      {tab === 'transaction' && (
        <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-6">
          {loadingDetail ? (
            <p className="text-sm text-slate-500">Fetching transaction from Horizon...</p>
          ) : !txDetail ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-sm text-slate-500">
                Select any transaction from the feed or paste a 64-character hash above.
              </p>
              {sampleTx && (
                <button
                  type="button"
                  onClick={() => openTxInExplorer(sampleTx)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-white omni-gradient-bg cursor-pointer"
                >
                  Load Latest Transaction
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 dark:border-white/10 pb-5">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-medium">
                    {txDetail.transaction.successful ? (
                      <span className="inline-flex items-center gap-1 text-emerald-500">
                        <CheckCircle2 className="h-4 w-4" /> Success
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-red-400">
                        <XCircle className="h-4 w-4" /> Failed
                      </span>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-500 font-mono">
                      Ledger #{txDetail.transaction.ledger.toLocaleString()}
                    </span>
                  </div>
                  <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                    {txDetail.transaction.humanSentence}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleExplainWithGemini}
                    disabled={aiExplaining}
                    className="h-10 px-4 rounded-xl text-xs font-semibold text-white omni-gradient-bg flex items-center gap-2 cursor-pointer"
                  >
                    <Bot className="h-4 w-4" />
                    <span>{aiExplaining ? 'Analyzing...' : 'Explain with Gemini AI'}</span>
                  </button>
                  <a
                    href={txDetail.transaction.horizonUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="h-10 px-4 rounded-xl text-xs font-medium border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 flex items-center gap-1.5"
                  >
                    <span>Horizon JSON</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>

              {aiTxExplanation && (
                <div className="p-4 rounded-xl bg-[#a855f7]/10 border border-[#a855f7]/30 space-y-1.5">
                  <p className="text-xs font-semibold text-[#22d3ee] flex items-center gap-1.5">
                    <Bot className="h-3.5 w-3.5" /> Gemini AI Plain-Language Explanation
                  </p>
                  <p className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-line leading-relaxed">
                    {aiTxExplanation}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 space-y-3">
                  <div>
                    <p className="text-xs text-slate-500">Transaction Hash</p>
                    <p className="font-mono text-xs break-all text-slate-900 dark:text-slate-100 mt-0.5">
                      {txDetail.transaction.hash}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Sender</p>
                    <button
                      type="button"
                      onClick={() => openAccountInExplorer(txDetail.transaction.sourceAccount)}
                      className="font-mono text-xs break-all text-[#22d3ee] hover:underline text-left mt-0.5 cursor-pointer"
                    >
                      {txDetail.transaction.sourceAccount}
                    </button>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Receiver</p>
                    <button
                      type="button"
                      onClick={() => openAccountInExplorer(txDetail.transaction.receiverAccount)}
                      className="font-mono text-xs break-all text-[#a855f7] hover:underline text-left mt-0.5 cursor-pointer"
                    >
                      {txDetail.transaction.receiverAccount}
                    </button>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-slate-500">Amount</p>
                    <p className="font-mono text-base font-bold text-slate-900 dark:text-white tabular-nums mt-0.5">
                      {txDetail.transaction.amount} {txDetail.transaction.assetCode}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Fee Charged</p>
                    <p className="font-mono text-base font-semibold text-slate-900 dark:text-white tabular-nums mt-0.5">
                      {txDetail.transaction.feeCharged} Pi
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Memo</p>
                    <p className="text-sm text-slate-900 dark:text-slate-200 mt-0.5">
                      {txDetail.transaction.memo || 'No memo attached'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Timestamp</p>
                    <p className="text-xs font-mono text-slate-700 dark:text-slate-300 tabular-nums mt-0.5">
                      {new Date(txDetail.transaction.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>
            </>
          )}
        </section>
      )}

      {/* TAB 4: ACCOUNT DETAIL & SCAM SCORE */}
      {tab === 'account' && (
        <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-6">
          {loadingDetail ? (
            <p className="text-sm text-slate-500">Loading account from Horizon...</p>
          ) : !accountDetail ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-sm text-slate-500">
                Enter a G... wallet address or @username to inspect balances, trustlines, and AI Scam Score.
              </p>
              <button
                type="button"
                onClick={() => openAccountInExplorer('GCKOSASIH7XOMNIHUB88MAINNETVALIDATOR991A')}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-white omni-gradient-bg cursor-pointer"
              >
                Inspect @kosasih Wallet
              </button>
            </div>
          ) : (
            <>
              {(() => {
                const score = aiSafetyResult?.trustScore ?? accountDetail.risk.trustScore
                const level = aiSafetyResult?.riskLevel ?? accountDetail.risk.riskLevel
                const summary = aiSafetyResult?.summary ?? accountDetail.risk.summary
                const signals = aiSafetyResult?.signals ?? accountDetail.risk.signals
                const isTrusted = level === 'Trusted'
                const isHighRisk = level === 'High Risk'

                return (
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="space-y-1 min-w-0">
                          <p className="text-xs text-slate-500">Account Public Key</p>
                          <h2 className="font-mono text-sm sm:text-base font-bold break-all text-slate-900 dark:text-white">
                            {accountDetail.id}
                          </h2>
                          <p className="text-xs text-slate-500 tabular-nums">
                            Created approx. {new Date(accountDetail.createdAt).toLocaleDateString()} · Last ledger #{accountDetail.lastModifiedLedger.toLocaleString()}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={handleAuditWithGemini}
                          disabled={aiCheckingWallet}
                          className="h-10 px-4 rounded-xl text-xs font-semibold text-white omni-gradient-bg flex items-center gap-2 shrink-0 cursor-pointer"
                        >
                          <Bot className="h-4 w-4" />
                          <span>{aiCheckingWallet ? 'Auditing...' : 'Run Gemini AI Audit'}</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {accountDetail.balances.map((b, i) => (
                          <div
                            key={`${b.assetCode}-${i}`}
                            className="p-4 rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10"
                          >
                            <p className="text-xs text-slate-500">
                              {b.assetType === 'native' ? 'Native Balance' : `Trustline · ${b.assetCode}`}
                            </p>
                            <p className="font-mono text-lg font-bold text-slate-900 dark:text-white tabular-nums mt-1">
                              {b.balance} {b.assetCode}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Trust / Scam Score Card */}
                    <div className="p-5 rounded-2xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-500">
                          Wallet Trust Score
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-semibold ${
                            isTrusted
                              ? 'text-emerald-500'
                              : isHighRisk
                                ? 'text-red-400'
                                : 'text-amber-400'
                          }`}
                        >
                          {isTrusted ? (
                            <ShieldCheck className="h-4 w-4" />
                          ) : isHighRisk ? (
                            <ShieldAlert className="h-4 w-4" />
                          ) : (
                            <AlertTriangle className="h-4 w-4" />
                          )}
                          {level}
                        </span>
                      </div>

                      <div className="flex items-baseline gap-2">
                        <span className="font-display text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                          {score}
                        </span>
                        <span className="text-xs text-slate-500">/ 100</span>
                      </div>

                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {summary}
                      </p>

                      <ul className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-white/10 text-xs text-slate-500 dark:text-slate-400">
                        {signals.map((s, idx) => (
                          <li key={idx}>· {s}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )
              })()}

              {/* Recent 20 Account Transactions */}
              <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-white/10">
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  Recent Transactions ({accountDetail.recentTransactions.length})
                </h3>
                <div className="divide-y divide-slate-200 dark:divide-white/5">
                  {accountDetail.recentTransactions.map((tx) => (
                    <button
                      key={tx.id}
                      type="button"
                      onClick={() => openTxInExplorer(tx.hash)}
                      className="w-full py-3 text-left flex items-center justify-between gap-3 hover:opacity-80 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {tx.humanSentence}
                        </p>
                        <p className="text-[11px] font-mono text-slate-500">
                          {tx.hash.slice(0, 16)}... · Ledger #{tx.ledger.toLocaleString()}
                        </p>
                      </div>
                      <span className="text-xs font-mono font-semibold text-[#22d3ee] tabular-nums shrink-0">
                        {tx.amount} Pi
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </section>
      )}
    </div>
  )
}
