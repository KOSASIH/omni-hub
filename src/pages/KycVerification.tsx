import React, { useState } from 'react'
import {
  ArrowUpRight,
  BadgeCheck,
  CheckCircle2,
  Clock,
  CreditCard,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react'
import { useOmni } from '../context/OmniContext'
import PioneerIdCard from '../components/PioneerIdCard'
import { safeFetchJson } from '../lib/safeFetch'
import type { KycState } from '../types/omni'

export const KycVerification: React.FC = () => {
  const { kycState, setKycState, session, notify } = useOmni()
  const [verifyingHandle, setVerifyingHandle] = useState<string | null>(null)
  const [wizardOpen, setWizardOpen] = useState(false)
  const [wizardHandle, setWizardHandle] = useState('@sari')
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1)

  const handleVerifySeller = async (handle: string) => {
    setVerifyingHandle(handle)
    try {
      const res = await safeFetchJson<KycState>('/api/kyc/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ handle }),
      })
      if (!res.ok || !res.data) {
        notify(res.error || 'KYC verification request failed.', 'error')
        return
      }
      setKycState(res.data)
      notify(`${handle} is now VERIFIED with blue check badge & 5,000 Pi daily limit!`)
    } finally {
      setVerifyingHandle(null)
    }
  }

  const openWizardFor = (handle: string) => {
    setWizardHandle(handle)
    setWizardStep(1)
    setWizardOpen(true)
  }

  const handleCompleteWizard = async () => {
    await handleVerifySeller(wizardHandle)
    setWizardOpen(false)
  }

  const steps = kycState?.steps || []
  const sellers = kycState?.sellers || []
  const myStatus = kycState?.status || 'VERIFIED'
  const myTrust = kycState?.trustScore ?? 98

  return (
    <div className="space-y-6">
      {/* Header Profile Status Card */}
      <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-start sm:items-center gap-4">
          <div className="h-14 w-14 rounded-2xl omni-gradient-bg text-white font-display text-xl font-bold flex items-center justify-center shrink-0">
            {(kycState?.handle || session.username).replace('@', '').slice(0, 2).toUpperCase()}
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                {kycState?.handle || session.username}
              </h1>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-sky-500/15 text-sky-400 border border-sky-400/35">
                <BadgeCheck className="h-4 w-4 text-sky-400" />
                <span>{myStatus}</span>
              </span>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Identity attested on OMNI HUB · Daily Escrow &amp; Transfer Limit:{' '}
              <span className="font-semibold text-slate-900 dark:text-white tabular-nums">
                {(kycState?.dailyLimitPi ?? 5000).toLocaleString()} Pi
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="px-4 py-3 rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-right">
            <span className="text-[11px] text-slate-500 block">Trust Score</span>
            <span className="font-display text-2xl font-bold text-[#22d3ee] tabular-nums">
              {myTrust}/100
            </span>
          </div>

          <button
            type="button"
            onClick={() => openWizardFor('@pioneer_new')}
            className="h-11 px-5 rounded-xl text-xs font-semibold text-white omni-gradient-bg flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>Verify Now</span>
          </button>
        </div>
      </section>

      {/* Embedded Pioneer ID Card */}
      <PioneerIdCard />

      {/* 3 Verification Steps */}
      <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Verification Checklist
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            All 3 identity &amp; wallet proofs required for Verified Pioneer status.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {steps.map((item) => {
            const Icon =
              item.step === 1 ? CreditCard : item.step === 2 ? UserCheck : Wallet
            return (
              <div
                key={item.step}
                className="rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="h-9 w-9 rounded-lg bg-[#22d3ee]/15 text-[#22d3ee] flex items-center justify-center">
                    <Icon className="h-4 w-4" />
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-bold ${
                      item.status === 'DONE' ? 'text-emerald-500' : 'text-amber-500'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {item.status}
                  </span>
                </div>

                <div>
                  <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    {item.step}. {item.title}
                  </p>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {item.detail}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Sellers Verification Directory + KYC Benefits */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        <div className="xl:col-span-2 rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Seller KYC Directory
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Inspect marketplace seller verification statuses or complete verification for pending accounts.
            </p>
          </div>

          <div className="space-y-3">
            {sellers.map((seller) => {
              const verified = seller.status === 'VERIFIED'
              return (
                <div
                  key={seller.handle}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-sm font-bold text-slate-900 dark:text-white">
                        {seller.handle}
                      </span>
                      <span className="text-xs text-slate-500">· {seller.displayName}</span>
                      {verified ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-sky-500/15 text-sky-400 border border-sky-400/35">
                          <BadgeCheck className="h-3.5 w-3.5" />
                          VERIFIED
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-500/15 text-amber-500 border border-amber-500/35">
                          <Clock className="h-3.5 w-3.5" />
                          PENDING
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 tabular-nums">
                      {seller.city} · Trust Score {seller.trustScore}/100 · Daily Limit{' '}
                      {seller.dailyLimitPi.toLocaleString()} Pi
                    </p>
                  </div>

                  {verified ? (
                    <span className="text-xs font-medium text-emerald-500 inline-flex items-center gap-1 shrink-0">
                      <CheckCircle2 className="h-4 w-4" />
                      Active Escrow Merchant
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={verifyingHandle === seller.handle}
                      onClick={() => openWizardFor(seller.handle)}
                      className="h-9 px-4 rounded-xl text-xs font-semibold text-white omni-gradient-bg flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>
                        {verifyingHandle === seller.handle ? 'Verifying...' : 'Verify Now'}
                      </span>
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {/* Benefits Card */}
        <aside className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#22d3ee]">
            <Sparkles className="h-4 w-4" />
            <span>Verified Pioneer Benefits</span>
          </div>

          <div className="space-y-3">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-slate-900 dark:text-white">
                  Higher Trust
                </span>
                <ShieldCheck className="h-4 w-4 text-emerald-500" />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Instant +20 Trust Score boost across OMNI Market, Explorer, and P2P Lending offers.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-slate-900 dark:text-white">
                  Higher Limit
                </span>
                <ArrowUpRight className="h-4 w-4 text-[#22d3ee]" />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Unlock 5,000 Pi daily escrow, QR checkout, and P2P borrowing limits (up from 500 Pi).
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-slate-900 dark:text-white">
                  Verified Badge
                </span>
                <BadgeCheck className="h-4 w-4 text-sky-400" />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Blue check badge displayed next to your @username in Global Chat, Market, and Social Feed.
              </p>
            </div>
          </div>
        </aside>
      </section>

      {/* Interactive 3-Step KYC Wizard Modal */}
      {wizardOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Complete KYC Verification
                </h3>
                <p className="text-xs text-slate-500">Account: {wizardHandle}</p>
              </div>
              <button
                type="button"
                onClick={() => setWizardOpen(false)}
                aria-label="Close modal"
                className="p-2 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                Pioneer Username
              </label>
              <input
                type="text"
                value={wizardHandle}
                onChange={(e) => setWizardHandle(e.target.value)}
                className="w-full h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-[#a855f7]"
              />
            </div>

            <div className="space-y-2.5">
              {[
                { s: 1 as const, label: '1. Upload Government ID Card' },
                { s: 2 as const, label: '2. Complete Face Liveness Check' },
                { s: 3 as const, label: '3. Link Mainnet Pi Wallet Signature' },
              ].map((item) => {
                const completed = wizardStep > item.s
                const current = wizardStep === item.s
                return (
                  <div
                    key={item.s}
                    className={`p-3 rounded-xl border text-xs flex items-center justify-between ${
                      completed
                        ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-500'
                        : current
                          ? 'bg-[#a855f7]/15 border-[#22d3ee]/50 text-slate-900 dark:text-white'
                          : 'bg-slate-50 dark:bg-[#0f0f19] border-slate-200 dark:border-white/10 text-slate-500'
                    }`}
                  >
                    <span className="font-semibold">{item.label}</span>
                    <span className="font-bold">{completed ? 'DONE' : current ? 'ACTIVE' : 'QUEUED'}</span>
                  </div>
                )
              })}
            </div>

            <div className="flex justify-end gap-3 pt-2">
              {wizardStep < 3 ? (
                <button
                  type="button"
                  onClick={() => setWizardStep((prev) => (prev === 1 ? 2 : 3))}
                  className="h-10 px-5 rounded-xl text-xs font-semibold text-white omni-gradient-bg cursor-pointer"
                >
                  Confirm Step {wizardStep} &amp; Continue
                </button>
              ) : (
                <button
                  type="button"
                  disabled={Boolean(verifyingHandle)}
                  onClick={handleCompleteWizard}
                  className="h-10 px-5 rounded-xl text-xs font-semibold text-white omni-gradient-bg cursor-pointer"
                >
                  {verifyingHandle ? 'Attesting...' : 'Approve & Issue Blue Badge'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
