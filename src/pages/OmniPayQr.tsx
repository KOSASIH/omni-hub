import React, { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import {
  ArrowDownLeft,
  ArrowUpRight,
  Camera,
  CheckCircle2,
  Copy,
  Lock,
  QrCode,
  ScanLine,
  ShieldCheck,
} from 'lucide-react'
import { useOmni } from '../context/OmniContext'
import { safeFetchJson } from '../lib/safeFetch'
import type { BankState, PayQrPayment, PayQrState } from '../types/omni'

const MERCHANT_QR_PRESETS = [
  { name: 'Warung Bu Tini', amount: 12.5 },
  { name: 'Kopi Gayo Artisan (@siti)', amount: 8.4 },
  { name: 'Dewa Keycaps Studio (@dewa)', amount: 42.5 },
]

export const OmniPayQr: React.FC = () => {
  const { payQrState, setPayQrState, bankState, setBankState, session, notify } = useOmni()

  const [piAmountInput, setPiAmountInput] = useState(
    String(payQrState?.requestedAmount ?? 25)
  )
  const [generating, setGenerating] = useState(false)

  const [scanMerchant, setScanMerchant] = useState(MERCHANT_QR_PRESETS[0].name)
  const [scanAmount, setScanAmount] = useState(String(MERCHANT_QR_PRESETS[0].amount))
  const [scanning, setScanning] = useState(false)
  const [releasingId, setReleasingId] = useState<string | null>(null)

  const qrPayload =
    payQrState?.qrPayload ||
    `omni://pay/${session.username}?amount=${Number(piAmountInput || 25).toFixed(2)}&escrow=true`
  const payments = payQrState?.payments || []

  const handleGenerateQr = async (e: React.FormEvent) => {
    e.preventDefault()
    const amt = Number(piAmountInput)
    if (!Number.isFinite(amt) || amt <= 0) {
      notify('Enter a positive Pi amount to generate QR.', 'error')
      return
    }
    setGenerating(true)
    try {
      const res = await safeFetchJson<{ payQrState: PayQrState; error?: string }>(
        '/api/payqr/generate',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ amount: amt }),
        }
      )
      if (!res.ok || !res.data) {
        notify(res.error || 'Failed to generate QR code.', 'error')
        return
      }
      setPayQrState(res.data.payQrState)
      notify(`Generated Escrow QR code for ${amt.toFixed(2)} Pi!`)
    } finally {
      setGenerating(false)
    }
  }

  const handleScanAndPay = async () => {
    const amt = Number(scanAmount)
    if (!Number.isFinite(amt) || amt <= 0) {
      notify('Enter a valid merchant QR payment amount.', 'error')
      return
    }
    setScanning(true)
    try {
      const res = await safeFetchJson<{
        payment: PayQrPayment
        payQrState: PayQrState
        bankState: BankState
        error?: string
      }>('/api/payqr/scan-pay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ merchantName: scanMerchant, amount: amt }),
      })
      if (!res.ok || !res.data) {
        notify(res.error || 'QR payment failed.', 'error')
        return
      }
      setPayQrState(res.data.payQrState)
      setBankState(res.data.bankState)
      notify(
        `Paid ${amt.toFixed(2)} Pi to ${scanMerchant} with OMNI Escrow Protection (${res.data.payment.escrowCode})!`
      )
    } finally {
      setScanning(false)
    }
  }

  const handleReleaseEscrow = async (id: string) => {
    setReleasingId(id)
    try {
      const res = await safeFetchJson<{
        payment: PayQrPayment
        payQrState: PayQrState
        bankState: BankState
      }>(`/api/payqr/${id}/release`, { method: 'POST' })
      if (res.ok && res.data) {
        setPayQrState(res.data.payQrState)
        setBankState(res.data.bankState)
        notify('Escrow released to merchant!')
      }
    } finally {
      setReleasingId(null)
    }
  }

  const copyPayload = async () => {
    try {
      await navigator.clipboard.writeText(qrPayload)
      notify('Copied OMNI Pay QR payment link!', 'info')
    } catch {
      notify('Payment link ready to share.', 'info')
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#22d3ee]">
            Escrow-Protected QR Payments · {session.username}
          </p>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            OMNI Pay QR
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Generate your instant receive QR code or scan any merchant QR with automatic OMNI Escrow buyer protection.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-xs whitespace-nowrap shrink-0">
            <span className="text-slate-500 dark:text-slate-400">Available: </span>
            <span className="font-bold text-slate-900 dark:text-white tabular-nums">
              {(bankState?.availableBalance ?? 0).toFixed(2)} Pi
            </span>
          </div>
          <div className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs font-semibold text-emerald-500 whitespace-nowrap shrink-0">
            <ShieldCheck className="h-4 w-4" />
            <span>Escrow Guard Active</span>
          </div>
        </div>
      </section>

      {/* My QR Code + Scan Merchant QR */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Left: Receive via My QR Code */}
        <div className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 flex flex-col justify-between gap-5">
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <QrCode className="h-5 w-5 text-[#a855f7]" />
                <span>My QR Code ({session.username})</span>
              </h2>
              <span className="text-xs font-bold text-[#22d3ee] tabular-nums">
                {(payQrState?.requestedAmount ?? 25).toFixed(2)} Pi
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Show this QR code to any Pioneer to receive escrow-protected Pi payments.
            </p>
          </div>

          <div className="flex flex-col items-center justify-center p-6 rounded-2xl bg-[#0a0a14] border border-[#a855f7]/35 space-y-4">
            <div className="p-4 rounded-2xl bg-white shadow-lg">
              <QRCodeSVG value={qrPayload} size={196} level="M" includeMargin={false} />
            </div>
            <div className="text-center space-y-1">
              <p className="text-xs font-mono text-slate-300 break-all max-w-xs">{qrPayload}</p>
              <button
                type="button"
                onClick={copyPayload}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#22d3ee] hover:underline cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Copy Payment URI</span>
              </button>
            </div>
          </div>

          <form onSubmit={handleGenerateQr} className="flex flex-col sm:flex-row gap-3">
            <input
              type="number"
              step="0.1"
              min="0.1"
              required
              value={piAmountInput}
              onChange={(e) => setPiAmountInput(e.target.value)}
              placeholder="Enter Pi Amount"
              className="flex-1 h-11 px-4 rounded-xl text-sm font-mono bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white tabular-nums focus:outline-none focus:border-[#a855f7]"
            />
            <button
              type="submit"
              disabled={generating}
              className="h-11 px-5 rounded-xl text-xs font-semibold text-white omni-gradient-bg disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {generating ? 'Updating...' : 'Generate QR'}
            </button>
          </form>
        </div>

        {/* Right: Scan QR Camera Viewfinder + Pay */}
        <div className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 flex flex-col justify-between gap-5">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Camera className="h-5 w-5 text-[#22d3ee]" />
              <span>Scan Merchant QR</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              All scanned QR payments route through OMNI Escrow so funds remain protected until receipt.
            </p>
          </div>

          {/* Camera Scan Viewfinder */}
          <div className="relative rounded-2xl bg-[#0a0a14] border border-white/10 p-6 flex flex-col items-center justify-center min-h-[245px] overflow-hidden">
            <div className="relative h-40 w-40 rounded-2xl border border-white/15 flex items-center justify-center">
              <span className="absolute top-0 left-0 h-5 w-5 border-t-2 border-l-2 border-[#22d3ee] rounded-tl-lg" />
              <span className="absolute top-0 right-0 h-5 w-5 border-t-2 border-r-2 border-[#22d3ee] rounded-tr-lg" />
              <span className="absolute bottom-0 left-0 h-5 w-5 border-b-2 border-l-2 border-[#a855f7] rounded-bl-lg" />
              <span className="absolute bottom-0 right-0 h-5 w-5 border-b-2 border-r-2 border-[#a855f7] rounded-br-lg" />
              <ScanLine className="h-12 w-12 text-[#22d3ee]" />
            </div>
            <p className="mt-4 text-xs text-slate-400 text-center">
              Camera Ready · Align merchant QR inside frame or select preset below
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {MERCHANT_QR_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => {
                    setScanMerchant(preset.name)
                    setScanAmount(String(preset.amount))
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                    scanMerchant === preset.name
                      ? 'border-[#22d3ee] text-[#22d3ee] bg-[#22d3ee]/10'
                      : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-[#0f0f19]'
                  }`}
                >
                  {preset.name} ({preset.amount} Pi)
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={scanMerchant}
                onChange={(e) => setScanMerchant(e.target.value)}
                placeholder="Merchant Name"
                className="h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-[#a855f7]"
              />
              <input
                type="number"
                step="0.1"
                min="0.1"
                value={scanAmount}
                onChange={(e) => setScanAmount(e.target.value)}
                placeholder="Amount Pi"
                className="h-10 px-3 rounded-xl text-sm font-mono bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white tabular-nums focus:outline-none focus:border-[#a855f7]"
              />
            </div>

            <button
              type="button"
              disabled={scanning}
              onClick={handleScanAndPay}
              className="h-11 w-full rounded-xl text-xs font-semibold text-white omni-gradient-bg disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer shadow-sm"
            >
              <ScanLine className="h-4 w-4" />
              <span>{scanning ? 'Processing Escrow QR...' : 'Scan Merchant QR to Pay'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Recent QR Payments (with Escrow Protection) */}
      <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Recent QR Payments
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Every QR transaction carries Escrow protection until delivery or handover is confirmed.
          </p>
        </div>

        <div className="space-y-3">
          {payments.map((pay) => {
            const isPaid = pay.direction === 'paid'
            const isProtected = pay.escrowStatus === 'Escrow Protected'
            return (
              <div
                key={pay.id}
                className="p-4 rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
                      isPaid
                        ? 'bg-[#a855f7]/15 text-[#a855f7]'
                        : 'bg-emerald-500/15 text-emerald-500'
                    }`}
                  >
                    {isPaid ? (
                      <ArrowUpRight className="h-4 w-4" />
                    ) : (
                      <ArrowDownLeft className="h-4 w-4" />
                    )}
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {isPaid
                        ? `Paid ${pay.amount.toFixed(2)} Pi to ${pay.counterparty}`
                        : `Received ${pay.amount.toFixed(2)} Pi from ${pay.counterparty}`}
                    </p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      {pay.escrowCode} · {new Date(pay.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                      isProtected
                        ? 'bg-[#22d3ee]/15 text-[#22d3ee] border-[#22d3ee]/35'
                        : 'bg-emerald-500/15 text-emerald-500 border-emerald-500/35'
                    }`}
                  >
                    {isProtected ? (
                      <Lock className="h-3.5 w-3.5" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                    {pay.escrowStatus}
                  </span>

                  {isProtected && isPaid && (
                    <button
                      type="button"
                      disabled={releasingId === pay.id}
                      onClick={() => handleReleaseEscrow(pay.id)}
                      className="h-8 px-3 rounded-lg text-xs font-semibold text-white omni-gradient-bg cursor-pointer whitespace-nowrap"
                    >
                      {releasingId === pay.id ? 'Releasing...' : 'Confirm Receipt'}
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
