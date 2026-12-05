import React, { useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  HandCoins,
  Lock,
  Plus,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react'
import { useOmni } from '../context/OmniContext'
import { safeFetchJson } from '../lib/safeFetch'
import type { BankState, LoanOffer, LoanStatus } from '../types/omni'

type MyLoanFilter = 'All' | 'Active' | 'Repaid' | 'Overdue'

export const P2PLending: React.FC = () => {
  const { loans, setLoans, bankState, setBankState, session, notify } = useOmni()
  const [filter, setFilter] = useState<MyLoanFilter>('All')
  const [fundingId, setFundingId] = useState<string | null>(null)
  const [repayingId, setRepayingId] = useState<string | null>(null)
  const [requestOpen, setRequestOpen] = useState(false)
  const [submittingRequest, setSubmittingRequest] = useState(false)

  const [formAmount, setFormAmount] = useState('35')
  const [formInterest, setFormInterest] = useState('7.5')
  const [formDuration, setFormDuration] = useState('30')
  const [formCollateral, setFormCollateral] = useState('125% Locked Pi Vault')
  const [formPurpose, setFormPurpose] = useState('Merchant inventory & hardware restock')

  const openOffers = useMemo(() => loans.filter((l) => l.status === 'Open'), [loans])
  const myLoans = useMemo(() => {
    const tracked = loans.filter((l) => l.status !== 'Open')
    if (filter === 'All') return tracked
    return tracked.filter((l) => l.status === filter)
  }, [loans, filter])

  const totalEscrowedPi = useMemo(
    () =>
      loans
        .filter((l) => l.status === 'Active' || l.status === 'Overdue')
        .reduce((acc, l) => acc + l.amount, 0),
    [loans]
  )

  const avgInterest = useMemo(() => {
    if (openOffers.length === 0) return 0
    return Number(
      (openOffers.reduce((acc, l) => acc + l.interestPct, 0) / openOffers.length).toFixed(1)
    )
  }, [openOffers])

  const handleLendPi = async (loan: LoanOffer) => {
    setFundingId(loan.id)
    try {
      const res = await safeFetchJson<{
        loan: LoanOffer
        loans: LoanOffer[]
        bankState: BankState
        error?: string
      }>(`/api/lending/${loan.id}/fund`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      })

      if (!res.ok || !res.data) {
        notify(res.error || 'Could not fund loan escrow.', 'error')
        return
      }
      setLoans(res.data.loans)
      setBankState(res.data.bankState)
      notify(
        `Funded ${loan.amount.toFixed(2)} Pi to ${loan.borrower} (${loan.id}). Escrow locked safely.`,
        'success'
      )
    } finally {
      setFundingId(null)
    }
  }

  const handleRepayLoan = async (loan: LoanOffer) => {
    setRepayingId(loan.id)
    try {
      const res = await safeFetchJson<{
        loan: LoanOffer
        loans: LoanOffer[]
        bankState: BankState
        interest: number
        totalPayout: number
        error?: string
      }>(`/api/lending/${loan.id}/repay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      })

      if (!res.ok || !res.data) {
        notify(res.error || 'Could not process loan repayment.', 'error')
        return
      }
      setLoans(res.data.loans)
      setBankState(res.data.bankState)
      notify(
        `Loan ${loan.id} repaid! Escrow released ${res.data.totalPayout.toFixed(2)} Pi (+${res.data.interest.toFixed(2)} Pi interest) to OMNI Bank.`,
        'success'
      )
    } finally {
      setRepayingId(null)
    }
  }

  const handleRequestLoan = async (e: React.FormEvent) => {
    e.preventDefault()
    const parsedAmt = Number(formAmount)
    const parsedInt = Number(formInterest)
    const parsedDur = Number(formDuration)
    if (
      !Number.isFinite(parsedAmt) ||
      parsedAmt <= 0 ||
      !Number.isFinite(parsedInt) ||
      parsedInt <= 0 ||
      !Number.isFinite(parsedDur) ||
      parsedDur <= 0
    ) {
      notify('Enter valid positive amount, interest %, and duration.', 'error')
      return
    }
    setSubmittingRequest(true)
    try {
      const res = await safeFetchJson<{
        loan: LoanOffer
        loans: LoanOffer[]
        error?: string
      }>('/api/lending/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: parsedAmt,
          interestPct: parsedInt,
          durationDays: parsedDur,
          collateral: formCollateral,
          purpose: formPurpose,
        }),
      })

      if (!res.ok || !res.data) {
        notify(res.error || 'Failed to publish loan request.', 'error')
        return
      }

      setLoans(res.data.loans)
      setRequestOpen(false)
      notify(`Loan request ${res.data.loan.id} published to P2P Marketplace.`, 'success')
    } finally {
      setSubmittingRequest(false)
    }
  }

  const getStatusBadge = (status: LoanStatus) => {
    if (status === 'Repaid') {
      return 'bg-emerald-500/15 text-emerald-500 border-emerald-500/35'
    }
    if (status === 'Overdue') {
      return 'bg-red-500/15 text-red-500 border-red-500/35'
    }
    if (status === 'Active') {
      return 'bg-[#22d3ee]/15 text-[#22d3ee] border-[#22d3ee]/35'
    }
    return 'bg-[#a855f7]/15 text-[#a855f7] border-[#a855f7]/35'
  }

  const getTrustBadge = (score: number) => {
    if (score >= 90) return 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30'
    if (score >= 75) return 'bg-[#22d3ee]/15 text-[#22d3ee] border-[#22d3ee]/30'
    return 'bg-amber-500/15 text-amber-500 border-amber-500/30'
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#22d3ee]">Escrow-Backed Credit Marketplace</p>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            OMNI P2P Lending
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Lend Pi to verified Pioneers or request collateralized working capital protected by OMNI Escrow.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-xs">
            <span className="text-slate-500 dark:text-slate-400">Bank Available: </span>
            <span className="font-semibold text-slate-900 dark:text-white tabular-nums">
              {(bankState?.availableBalance ?? 0).toFixed(2)} Pi
            </span>
          </div>
          <button
            type="button"
            onClick={() => setRequestOpen(true)}
            className="h-10 px-4 rounded-xl text-xs font-semibold text-white omni-gradient-bg flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
          >
            <Plus className="h-4 w-4" />
            <span>Request Loan</span>
          </button>
        </div>
      </section>

      {/* KPI Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Open Loan Requests</span>
            <HandCoins className="h-4 w-4 text-[#a855f7]" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {openOffers.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Verified borrower offers</p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Active Escrow Locked</span>
            <Lock className="h-4 w-4 text-[#22d3ee]" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {totalEscrowedPi.toFixed(2)} Pi
          </p>
          <p className="mt-1 text-xs text-slate-500">Protected until repayment</p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Average Offer Interest</span>
            <Sparkles className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-emerald-500 tabular-nums">
            {avgInterest}%
          </p>
          <p className="mt-1 text-xs text-slate-500">Released upon settlement</p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Escrow Guard Status</span>
            <ShieldCheck className="h-4 w-4 text-[#22d3ee]" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white">
            Active
          </p>
          <p className="mt-1 text-xs text-slate-500">Signed by {session.username}</p>
        </div>
      </section>

      {/* Open Loan Offers Marketplace */}
      <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Loan Offers Marketplace
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Funding an offer locks your Pi inside OMNI Escrow until the borrower repays principal + interest.
            </p>
          </div>
        </div>

        {openOffers.length === 0 ? (
          <div className="p-8 rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-center text-sm text-slate-500">
            All current loan offers are funded. Click &ldquo;Request Loan&rdquo; to post a new request.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {openOffers.map((loan) => {
              const expectedInterest = Number(((loan.amount * loan.interestPct) / 100).toFixed(2))
              return (
                <div
                  key={loan.id}
                  className="rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 p-5 flex flex-col justify-between gap-4 hover:border-[#a855f7]/45 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono text-slate-500">{loan.id}</span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border ${getTrustBadge(
                          loan.trustScore
                        )}`}
                      >
                        Trust {loan.trustScore}/100
                      </span>
                    </div>

                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="font-display text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                          {loan.amount.toFixed(2)} Pi
                        </p>
                        <span className="text-sm font-semibold text-emerald-500 tabular-nums">
                          +{loan.interestPct}% ({expectedInterest} Pi)
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-medium text-[#22d3ee]">
                        Borrower: {loan.borrower}
                      </p>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {loan.purpose}
                    </p>

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 dark:border-white/10 text-xs">
                      <div>
                        <span className="text-slate-500 block">Duration</span>
                        <span className="font-semibold text-slate-900 dark:text-white tabular-nums">
                          {loan.durationDays} Days
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Collateral</span>
                        <span className="font-semibold text-slate-900 dark:text-white truncate block">
                          {loan.collateral}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={fundingId === loan.id}
                    onClick={() => handleLendPi(loan)}
                    className="h-10 w-full rounded-xl text-xs font-semibold text-white omni-gradient-bg disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <HandCoins className="h-4 w-4" />
                    <span>{fundingId === loan.id ? 'Locking Escrow...' : 'Lend Pi'}</span>
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* My Loans Section (Active, Repaid, Overdue) */}
      <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              My Loans &amp; Escrow Ledger
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Track Active, Repaid, and Overdue loans settled through OMNI Escrow.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {(['All', 'Active', 'Repaid', 'Overdue'] as MyLoanFilter[]).map((tab) => {
              const active = filter === tab
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`h-8 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'omni-gradient-bg text-white'
                      : 'bg-slate-100 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {tab}
                </button>
              )
            })}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-white/10 text-[11px] uppercase tracking-wider text-slate-500">
                <th className="py-3 pr-4">Loan ID</th>
                <th className="py-3 pr-4">Borrower</th>
                <th className="py-3 pr-4">Principal</th>
                <th className="py-3 pr-4">Interest</th>
                <th className="py-3 pr-4">Collateral</th>
                <th className="py-3 pr-4">Due Date</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 text-right">Escrow Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-white/10 text-sm">
              {myLoans.map((loan) => {
                const interestPi = Number(((loan.amount * loan.interestPct) / 100).toFixed(2))
                const totalReturn = Number((loan.amount + interestPi).toFixed(2))
                const canRepay = loan.status === 'Active' || loan.status === 'Overdue'
                return (
                  <tr key={loan.id} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02]">
                    <td className="py-3.5 pr-4 font-mono text-xs text-slate-500">{loan.id}</td>
                    <td className="py-3.5 pr-4">
                      <p className="font-semibold text-slate-900 dark:text-white">{loan.borrower}</p>
                      <p className="text-[11px] text-slate-500">Trust {loan.trustScore}/100</p>
                    </td>
                    <td className="py-3.5 pr-4 font-semibold text-slate-900 dark:text-white tabular-nums">
                      {loan.amount.toFixed(2)} Pi
                    </td>
                    <td className="py-3.5 pr-4 text-emerald-500 font-medium tabular-nums">
                      +{loan.interestPct}% ({interestPi} Pi)
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-slate-600 dark:text-slate-400">
                      {loan.collateral}
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-slate-500 tabular-nums">
                      {new Date(loan.dueDate).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 pr-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-semibold border ${getStatusBadge(
                          loan.status
                        )}`}
                      >
                        {loan.status === 'Overdue' && <AlertTriangle className="h-3 w-3" />}
                        {loan.status === 'Active' && <Clock className="h-3 w-3" />}
                        {loan.status === 'Repaid' && <CheckCircle2 className="h-3 w-3" />}
                        {loan.status}
                      </span>
                    </td>
                    <td className="py-3.5 text-right">
                      {canRepay ? (
                        <button
                          type="button"
                          disabled={repayingId === loan.id}
                          onClick={() => handleRepayLoan(loan)}
                          className="h-8 px-3 rounded-lg text-xs font-semibold text-white omni-gradient-bg disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          <ArrowUpRight className="h-3.5 w-3.5" />
                          <span>
                            {repayingId === loan.id
                              ? 'Releasing...'
                              : `Repay (${totalReturn} Pi)`}
                          </span>
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs text-emerald-500 font-medium">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Escrow Released
                        </span>
                      )}
                    </td>
                  </tr>
                )
              })}
              {myLoans.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-xs text-slate-500">
                    No loans match the {filter} filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Request Loan Modal */}
      {requestOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Request Escrow-Backed Loan
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Your borrower Trust Score ({96}/100) and collateral terms are shown to lenders.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRequestOpen(false)}
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleRequestLoan} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Amount (Pi)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="1"
                    required
                    value={formAmount}
                    onChange={(e) => setFormAmount(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white tabular-nums focus:outline-none focus:border-[#a855f7]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Interest (%)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="1"
                    required
                    value={formInterest}
                    onChange={(e) => setFormInterest(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white tabular-nums focus:outline-none focus:border-[#a855f7]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Duration (Days)
                  </label>
                  <input
                    type="number"
                    min="7"
                    required
                    value={formDuration}
                    onChange={(e) => setFormDuration(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white tabular-nums focus:outline-none focus:border-[#a855f7]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Collateral Backing
                </label>
                <input
                  type="text"
                  required
                  value={formCollateral}
                  onChange={(e) => setFormCollateral(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-[#a855f7]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Purpose
                </label>
                <textarea
                  rows={2}
                  required
                  value={formPurpose}
                  onChange={(e) => setFormPurpose(e.target.value)}
                  className="w-full p-3 rounded-xl text-sm bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-[#a855f7]"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setRequestOpen(false)}
                  className="h-10 px-4 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingRequest}
                  className="h-10 px-5 rounded-xl text-xs font-semibold text-white omni-gradient-bg disabled:opacity-50 cursor-pointer"
                >
                  {submittingRequest ? 'Publishing...' : 'Publish Loan Offer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
