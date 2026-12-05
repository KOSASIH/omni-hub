import React, { useState } from 'react'
import {
  CheckCircle2,
  FileImage,
  Lock,
  Scale,
  ShieldAlert,
  Upload,
} from 'lucide-react'
import { useOmni } from '../context/OmniContext'
import { safeFetchJson } from '../lib/safeFetch'
import type { BankState, DisputeCase, EscrowOrder, MerchantState } from '../types/omni'

export const DisputeCenter: React.FC = () => {
  const {
    disputes,
    setDisputes,
    setEscrowOrders,
    setBankState,
    setMerchantState,
    setActiveModule,
    notify,
  } = useOmni()

  const [evidenceNote, setEvidenceNote] = useState<Record<string, string>>({})
  const [evidenceImg, setEvidenceImg] = useState<Record<string, string>>({})
  const [submittingId, setSubmittingId] = useState<string | null>(null)
  const [resolvingId, setResolvingId] = useState<string | null>(null)

  const handleFileSelect = (disputeId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setEvidenceImg((prev) => ({ ...prev, [disputeId]: reader.result as string }))
      }
    }
    reader.readAsDataURL(file)
  }

  const handleSubmitEvidence = async (disputeId: string, e: React.FormEvent) => {
    e.preventDefault()
    const note = (evidenceNote[disputeId] || '').trim()
    const imageUrl = evidenceImg[disputeId] || ''
    if (!note && !imageUrl) {
      notify('Add an evidence note or upload an image first.', 'error')
      return
    }
    setSubmittingId(disputeId)
    try {
      const res = await safeFetchJson<{ disputes: DisputeCase[] }>(
        `/api/disputes/${disputeId}/evidence`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ note, imageUrl }),
        }
      )
      if (!res.ok || !res.data) {
        notify(res.error || 'Could not upload evidence.', 'error')
        return
      }
      setDisputes(res.data.disputes)
      setEvidenceNote((prev) => ({ ...prev, [disputeId]: '' }))
      setEvidenceImg((prev) => ({ ...prev, [disputeId]: '' }))
      notify(`Evidence attached to dispute ${disputeId}.`)
    } finally {
      setSubmittingId(null)
    }
  }

  const handleAdminDecision = async (
    disputeId: string,
    decision: 'Refund Buyer' | 'Release to Seller'
  ) => {
    setResolvingId(disputeId)
    try {
      const res = await safeFetchJson<{
        disputes: DisputeCase[]
        escrowOrders: EscrowOrder[]
        bankState: BankState
        merchantState?: MerchantState
      }>(`/api/disputes/${disputeId}/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision }),
      })
      if (!res.ok || !res.data) {
        notify(res.error || 'Failed to resolve dispute.', 'error')
        return
      }
      setDisputes(res.data.disputes)
      setEscrowOrders(res.data.escrowOrders)
      setBankState(res.data.bankState)
      if (res.data.merchantState) setMerchantState(res.data.merchantState)
      notify(`Dispute ${disputeId} resolved: ${decision}.`)
    } finally {
      setResolvingId(null)
    }
  }

  const openDisputes = disputes.filter((d) => d.status === 'DISPUTED - Under Review')
  const frozenTotal = openDisputes.reduce((sum, d) => sum + d.amount, 0)
  const resolvedCount = disputes.length - openDisputes.length

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#22d3ee]">Escrow Protection & Arbitration</p>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <Scale className="h-6 w-6 text-[#a855f7]" />
            <span>Dispute Center</span>
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Review frozen escrow orders, upload photo evidence, and execute admin resolution verdicts.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveModule('market')}
          className="h-10 px-4 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-200 hover:border-[#22d3ee]/40 whitespace-nowrap shrink-0 cursor-pointer"
        >
          Return to Omni Market
        </button>
      </section>

      {/* Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-5 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">Under Review</p>
          <p className="font-display text-2xl font-bold text-amber-500 tabular-nums">
            {openDisputes.length}
          </p>
          <p className="text-xs text-slate-500">Active frozen escrow disputes</p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-5 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">Frozen Escrow Vault</p>
          <p className="font-display text-2xl font-bold text-slate-900 dark:text-white font-mono tabular-nums">
            {frozenTotal.toFixed(2)} Pi
          </p>
          <p className="text-xs text-slate-500">Locked until admin decision</p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-5 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">Resolved Cases</p>
          <p className="font-display text-2xl font-bold text-emerald-500 tabular-nums">
            {resolvedCount}
          </p>
          <p className="text-xs text-slate-500">Settled via Refund or Release</p>
        </div>
      </section>

      {/* Disputes List */}
      <div className="space-y-5">
        {disputes.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-10 text-center text-sm text-slate-500">
            No disputes found. Open a dispute from any active Escrow Order in Omni Market.
          </div>
        ) : (
          disputes.map((dispute) => {
            const isOpen = dispute.status === 'DISPUTED - Under Review'
            return (
              <section
                key={dispute.id}
                className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-5"
              >
                {/* Top Meta Row */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-white/10">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                      <span className="text-[#22d3ee] font-semibold">{dispute.id}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-500">Order {dispute.orderId}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-sans font-semibold ${
                          isOpen
                            ? 'bg-amber-500/15 text-amber-500 border-amber-500/35'
                            : 'bg-emerald-500/15 text-emerald-500 border-emerald-500/35'
                        }`}
                      >
                        {isOpen ? (
                          <Lock className="h-3 w-3" />
                        ) : (
                          <CheckCircle2 className="h-3 w-3" />
                        )}
                        {dispute.status}
                      </span>
                    </div>
                    <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      {dispute.productTitle}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Buyer {dispute.buyer} · Seller {dispute.seller} · Frozen Amount{' '}
                      <span className="font-mono font-semibold text-slate-900 dark:text-white">
                        {dispute.amount.toFixed(2)} Pi
                      </span>
                    </p>
                  </div>

                  {/* Admin Decision Buttons */}
                  {isOpen ? (
                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        disabled={resolvingId === dispute.id}
                        onClick={() => handleAdminDecision(dispute.id, 'Refund Buyer')}
                        className="h-10 px-4 rounded-xl text-xs font-semibold bg-amber-500/15 text-amber-500 border border-amber-500/35 hover:bg-amber-500/25 cursor-pointer"
                      >
                        Admin: Refund Buyer
                      </button>
                      <button
                        type="button"
                        disabled={resolvingId === dispute.id}
                        onClick={() => handleAdminDecision(dispute.id, 'Release to Seller')}
                        className="h-10 px-4 rounded-xl text-xs font-semibold text-white omni-gradient-bg hover:opacity-95 cursor-pointer"
                      >
                        Admin: Release to Seller
                      </button>
                    </div>
                  ) : (
                    <div className="text-xs font-semibold text-emerald-500 flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Decision Executed: {dispute.decision}</span>
                    </div>
                  )}
                </div>

                {/* Dispute Reason */}
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300">
                  <ShieldAlert className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">Dispute Reason</p>
                    <p className="mt-0.5 leading-relaxed">{dispute.reason}</p>
                  </div>
                </div>

                {/* Evidence Gallery & Timeline */}
                <div className="space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Submitted Evidence ({dispute.evidence.length})
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {dispute.evidence.map((ev) => (
                      <div
                        key={ev.id}
                        className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 space-y-2"
                      >
                        <div className="flex items-center justify-between text-[11px] text-slate-500">
                          <span className="font-semibold text-[#22d3ee]">{ev.submittedBy}</span>
                          <span className="tabular-nums">
                            {new Date(ev.timestamp).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        <p className="text-xs text-slate-700 dark:text-slate-300">{ev.note}</p>
                        {ev.imageUrl && (
                          <img
                            src={ev.imageUrl}
                            alt="Dispute evidence"
                            className="w-full max-h-40 object-cover rounded-lg border border-white/10"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Upload Evidence Form */}
                {isOpen && (
                  <form
                    onSubmit={(e) => handleSubmitEvidence(dispute.id, e)}
                    className="pt-3 border-t border-slate-200 dark:border-white/10 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
                  >
                    <input
                      type="text"
                      value={evidenceNote[dispute.id] || ''}
                      onChange={(e) =>
                        setEvidenceNote((prev) => ({ ...prev, [dispute.id]: e.target.value }))
                      }
                      placeholder="Add statement, tracking proof, or inspection note..."
                      className="flex-1 h-10 px-3.5 rounded-xl text-xs bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-[#a855f7]"
                    />
                    <label className="h-10 px-3.5 rounded-xl text-xs font-medium bg-slate-100 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0">
                      <FileImage className="h-3.5 w-3.5 text-[#22d3ee]" />
                      <span>{evidenceImg[dispute.id] ? 'Photo Ready' : 'Upload Photo'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleFileSelect(dispute.id, e)}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="submit"
                      disabled={submittingId === dispute.id}
                      className="h-10 px-4 rounded-xl text-xs font-semibold text-white omni-gradient-bg flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>{submittingId === dispute.id ? 'Uploading...' : 'Submit Evidence'}</span>
                    </button>
                  </form>
                )}
              </section>
            )
          })
        )}
      </div>
    </div>
  )
}
