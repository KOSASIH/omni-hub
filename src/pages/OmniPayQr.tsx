import React, { useEffect, useRef, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Camera,
  CheckCircle2,
  Copy,
  Lock,
  QrCode,
  ScanLine,
  ShieldCheck,
  Sparkles,
  VideoOff,
  X,
} from 'lucide-react'
import { useOmni } from '../context/OmniContext'
import { safeFetchJson } from '../lib/safeFetch'
import type { BankState, PayQrPayment, PayQrState } from '../types/omni'

interface PendingQrConfirmation {
  merchantLabel: string
  merchantHandle: string
  amount: number
  source: 'camera' | 'manual' | 'demo'
}

const MANUAL_QUICK_TARGETS = [
  { label: 'Kopi Gayo Artisan (@siti)', target: 'omni://pay/@siti?amount=8.40', amount: '8.40' },
  { label: 'Warung Bu Tini', target: 'Warung Bu Tini', amount: '12.50' },
  { label: '@dewa', target: 'omni://pay/@dewa?amount=42.50', amount: '42.50' },
]

function parseMerchantAndAmount(rawTarget: string, fallbackAmount: string): {
  merchant: string
  amount: number
} {
  const trimmed = rawTarget.trim()
  let merchant = trimmed || '@siti'
  let parsedAmt = Number(fallbackAmount)

  if (trimmed.toLowerCase().startsWith('omni://')) {
    try {
      const normalized = trimmed.replace(/^omni:\/\//i, 'https://omni.local/')
      const url = new URL(normalized)
      const pathParts = url.pathname.split('/').filter(Boolean)
      if (pathParts.length >= 2 && pathParts[0] === 'pay') {
        merchant = decodeURIComponent(pathParts[1])
      } else if (pathParts.length >= 1) {
        merchant = decodeURIComponent(pathParts[pathParts.length - 1])
      }
      const qAmt = url.searchParams.get('amount')
      if (qAmt && Number.isFinite(Number(qAmt)) && Number(qAmt) > 0) {
        parsedAmt = Number(qAmt)
      }
    } catch {
      const handleMatch = trimmed.match(/@[a-z0-9_]+/i)
      if (handleMatch) merchant = handleMatch[0]
      const amtMatch = trimmed.match(/amount=([0-9]+(?:\.[0-9]+)?)/i)
      if (amtMatch) parsedAmt = Number(amtMatch[1])
    }
  }

  return { merchant, amount: parsedAmt }
}

export const OmniPayQr: React.FC = () => {
  const { payQrState, setPayQrState, bankState, setBankState, session, notify } = useOmni()

  // Left: Receive QR Generator
  const [piAmountInput, setPiAmountInput] = useState(
    String(payQrState?.requestedAmount ?? 25)
  )
  const [generating, setGenerating] = useState(false)

  // Right: Camera Permission & Live Preview
  const [permissionPromptOpen, setPermissionPromptOpen] = useState(false)
  const [cameraActive, setCameraActive] = useState(false)
  const [cameraBlockedMsg, setCameraBlockedMsg] = useState<string | null>(null)
  const [requestingCamera, setRequestingCamera] = useState(false)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)

  // Manual Entry Fallback
  const [manualUriOrHandle, setManualUriOrHandle] = useState('')
  const [manualAmount, setManualAmount] = useState('')

  // Confirmation Modal & Success Banner
  const [pendingConfirm, setPendingConfirm] = useState<PendingQrConfirmation | null>(null)
  const [processingPayment, setProcessingPayment] = useState(false)
  const [lastSuccessMsg, setLastSuccessMsg] = useState<string | null>(null)
  const [releasingId, setReleasingId] = useState<string | null>(null)

  const qrPayload =
    payQrState?.qrPayload ||
    `omni://pay/${session.username}?amount=${Number(piAmountInput || 25).toFixed(2)}&escrow=true`
  const payments = payQrState?.payments || []

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    setCameraActive(false)
  }

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop())
      }
    }
  }, [])

  // Attach active MediaStream once <video> mounts
  useEffect(() => {
    if (cameraActive && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current
      videoRef.current.play().catch(() => {
        // Ignore autoplay promise interruptions
      })
    }
  }, [cameraActive])

  const handleOpenCameraPrompt = () => {
    setCameraBlockedMsg(null)
    setPermissionPromptOpen(true)
  }

  const handleRequestCameraPermission = async () => {
    setPermissionPromptOpen(false)
    setCameraBlockedMsg(null)
    setRequestingCamera(true)

    try {
      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        setCameraActive(false)
        setCameraBlockedMsg(
          'Camera blocked. Click Allow in browser address bar, or use Manual Entry below.'
        )
        return
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      })
      streamRef.current = stream
      setCameraActive(true)
      notify('Camera scanner active. Point at a merchant QR or tap Simulate Scan (Demo).', 'info')
    } catch {
      stopCamera()
      setCameraBlockedMsg(
        'Camera blocked. Click Allow in browser address bar, or use Manual Entry below.'
      )
    } finally {
      setRequestingCamera(false)
    }
  }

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

  const handleManualTargetChange = (val: string) => {
    setManualUriOrHandle(val)
    if (val.toLowerCase().startsWith('omni://')) {
      const parsed = parseMerchantAndAmount(val, manualAmount)
      if (Number.isFinite(parsed.amount) && parsed.amount > 0) {
        setManualAmount(parsed.amount.toFixed(2))
      }
    }
  }

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const { merchant, amount } = parseMerchantAndAmount(manualUriOrHandle, manualAmount)
    if (!merchant.trim()) {
      notify('Enter a Payment URI or merchant @username.', 'error')
      return
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      notify('Enter a valid positive Pi amount.', 'error')
      return
    }
    setPendingConfirm({
      merchantLabel: merchant,
      merchantHandle: merchant,
      amount: Number(amount.toFixed(2)),
      source: 'manual',
    })
  }

  const handleSimulateDemoScan = () => {
    setPendingConfirm({
      merchantLabel: 'Kopi Gayo Artisan (@siti)',
      merchantHandle: '@siti',
      amount: 8.4,
      source: 'demo',
    })
  }

  const handleConfirmEscrowPayment = async () => {
    if (!pendingConfirm) return
    setProcessingPayment(true)
    try {
      const res = await safeFetchJson<{
        payment: PayQrPayment
        payQrState: PayQrState
        bankState: BankState
        error?: string
      }>('/api/payqr/scan-pay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merchantName: pendingConfirm.merchantHandle,
          amount: pendingConfirm.amount,
        }),
      })
      if (!res.ok || !res.data) {
        notify(res.error || 'QR payment failed.', 'error')
        return
      }
      setPayQrState(res.data.payQrState)
      setBankState(res.data.bankState)
      const successMessage = `Paid ${pendingConfirm.amount.toFixed(2)} Pi to ${pendingConfirm.merchantHandle} via QR - Escrow Active`
      setLastSuccessMsg(successMessage)
      notify(successMessage)
      if (pendingConfirm.source === 'manual') {
        setManualUriOrHandle('')
        setManualAmount('')
      }
      setPendingConfirm(null)
    } finally {
      setProcessingPayment(false)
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
            Generate your instant receive QR code, scan with your camera, or pay manually using a payment URI or @username.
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

      {lastSuccessMsg && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/35 flex items-center justify-between gap-3 text-xs font-semibold text-emerald-500">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{lastSuccessMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setLastSuccessMsg(null)}
            aria-label="Dismiss payment confirmation"
            className="text-emerald-400 hover:text-emerald-200 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* My QR Code + Camera Scanner & Manual Entry */}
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

        {/* Right: Camera Scanner + Simulate Scan + Manual Entry Fallback */}
        <div className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 flex flex-col justify-between gap-5">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Camera className="h-5 w-5 text-[#22d3ee]" />
              <span>Scan Merchant QR</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Scan with your camera, test with Simulate Scan (Demo), or enter a merchant URI manually below.
            </p>
          </div>

          {/* Live Camera Preview Box with Scanning Frame Animation */}
          <div className="relative rounded-2xl bg-[#0a0a14] border border-white/10 overflow-hidden min-h-[220px] flex flex-col items-center justify-center">
            {cameraActive ? (
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="absolute inset-0 w-full h-full object-cover opacity-85"
                />
                <div className="relative z-10 flex flex-col items-center justify-center p-4">
                  <div className="relative h-40 w-40 rounded-2xl border border-white/25 flex items-center justify-center overflow-hidden bg-black/20">
                    <span className="absolute top-0 left-0 h-5 w-5 border-t-2 border-l-2 border-[#22d3ee] rounded-tl-lg" />
                    <span className="absolute top-0 right-0 h-5 w-5 border-t-2 border-r-2 border-[#22d3ee] rounded-tr-lg" />
                    <span className="absolute bottom-0 left-0 h-5 w-5 border-b-2 border-l-2 border-[#a855f7] rounded-bl-lg" />
                    <span className="absolute bottom-0 right-0 h-5 w-5 border-b-2 border-r-2 border-[#a855f7] rounded-br-lg" />
                    <div className="omni-scan-line w-36 h-0.5 bg-gradient-to-r from-[#a855f7] via-[#22d3ee] to-[#a855f7] shadow-[0_0_12px_#22d3ee]" />
                  </div>
                  <p className="mt-3 px-3 py-1 rounded-lg bg-black/70 text-[11px] font-medium text-[#22d3ee]">
                    Live Camera Active · Scanning for OMNI QR...
                  </p>
                </div>
              </>
            ) : (
              <div className="p-6 flex flex-col items-center justify-center text-center">
                <div className="relative h-36 w-36 rounded-2xl border border-white/15 flex items-center justify-center overflow-hidden">
                  <span className="absolute top-0 left-0 h-5 w-5 border-t-2 border-l-2 border-[#22d3ee] rounded-tl-lg" />
                  <span className="absolute top-0 right-0 h-5 w-5 border-t-2 border-r-2 border-[#22d3ee] rounded-tr-lg" />
                  <span className="absolute bottom-0 left-0 h-5 w-5 border-b-2 border-l-2 border-[#a855f7] rounded-bl-lg" />
                  <span className="absolute bottom-0 right-0 h-5 w-5 border-b-2 border-r-2 border-[#a855f7] rounded-br-lg" />
                  <div className="omni-scan-line w-32 h-0.5 bg-gradient-to-r from-transparent via-[#22d3ee] to-transparent opacity-75" />
                  <ScanLine className="h-10 w-10 text-[#22d3ee]" />
                </div>
                <p className="mt-3 text-xs text-slate-400">
                  Tap &ldquo;Scan Merchant QR to Pay&rdquo; to request camera access or use Demo / Manual Entry.
                </p>
              </div>
            )}
          </div>

          {/* Camera Denied / Blocked Warning */}
          {cameraBlockedMsg && (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/35 flex items-start gap-2.5 text-xs font-medium text-amber-800 dark:text-amber-200">
              <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
              <span>{cameraBlockedMsg}</span>
            </div>
          )}

          {/* Primary Scan + Simulate Scan Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {cameraActive ? (
              <button
                type="button"
                onClick={stopCamera}
                className="h-10 px-4 rounded-xl text-xs font-semibold bg-slate-800 text-white border border-white/15 flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <VideoOff className="h-4 w-4 text-amber-400" />
                <span>Stop Camera</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={requestingCamera}
                onClick={handleOpenCameraPrompt}
                className="h-10 px-4 rounded-xl text-xs font-semibold text-white omni-gradient-bg disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shadow-sm"
              >
                <Camera className="h-4 w-4" />
                <span>{requestingCamera ? 'Opening Camera...' : 'Scan Merchant QR to Pay'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleSimulateDemoScan}
              className="h-10 px-4 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-[#0f0f19] border border-[#22d3ee]/45 text-slate-900 dark:text-[#22d3ee] hover:bg-[#22d3ee]/10 flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="h-4 w-4" />
              <span>Simulate Scan (Demo)</span>
            </button>
          </div>

          {/* Manual Entry Fallback Section (Always Works Without Camera) */}
          <form
            onSubmit={handleManualSubmit}
            className="pt-4 border-t border-slate-200 dark:border-white/10 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                OR Enter Manually
              </p>
              <span className="text-[11px] text-emerald-500 font-medium">
                Works without camera
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {MANUAL_QUICK_TARGETS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    setManualUriOrHandle(item.target)
                    setManualAmount(item.amount)
                  }}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-100 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-[#22d3ee]/50 cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                required
                value={manualUriOrHandle}
                onChange={(e) => handleManualTargetChange(e.target.value)}
                placeholder="Paste Payment URI or Merchant Username"
                aria-label="Paste Payment URI or Merchant Username"
                className="sm:col-span-2 h-10 px-3 rounded-xl text-xs bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-[#a855f7]"
              />
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={manualAmount}
                onChange={(e) => setManualAmount(e.target.value)}
                placeholder="Amount Pi"
                aria-label="Amount Pi"
                className="h-10 px-3 rounded-xl text-xs font-mono bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white tabular-nums focus:outline-none focus:border-[#a855f7]"
              />
            </div>

            <button
              type="submit"
              className="h-10 w-full rounded-xl text-xs font-semibold text-white omni-gradient-bg flex items-center justify-center gap-2 cursor-pointer shadow-sm"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Pay Now with Escrow</span>
            </button>
          </form>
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
                      {pay.escrowCode} ·{' '}
                      {new Date(pay.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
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

      {/* Camera Permission Prompt Modal */}
      {permissionPromptOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl omni-gradient-bg text-white flex items-center justify-center shrink-0">
                  <Camera className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    Camera Permission Required
                  </h3>
                  <p className="text-xs text-slate-500">OMNI Pay QR Scanner</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPermissionPromptOpen(false)}
                aria-label="Close permission prompt"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              Allow OMNI Hub to access camera to scan QR?
            </p>

            <div className="flex flex-col sm:flex-row justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setPermissionPromptOpen(false)
                  setCameraBlockedMsg(
                    'Camera blocked. Click Allow in browser address bar, or use Manual Entry below.'
                  )
                }}
                className="h-10 px-4 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                Use Manual Entry
              </button>
              <button
                type="button"
                onClick={handleRequestCameraPermission}
                className="h-10 px-5 rounded-xl text-xs font-semibold text-white omni-gradient-bg cursor-pointer"
              >
                Allow Camera Access
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Payment Confirmation Modal (Demo Scan or Manual Payment) */}
      {pendingConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-emerald-500/15 text-emerald-500 border border-emerald-500/35 flex items-center justify-center shrink-0">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    Confirm QR Escrow Payment
                  </h3>
                  <p className="text-xs text-[#22d3ee] font-medium">Escrow Protection ON</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPendingConfirm(null)}
                aria-label="Cancel payment"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 space-y-2">
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                Pay {pendingConfirm.amount.toFixed(2)} Pi to {pendingConfirm.merchantHandle}? Escrow Protection ON
              </p>
              <p className="text-xs text-slate-500">
                Merchant: {pendingConfirm.merchantLabel} · Funds stay safely held in OMNI Escrow until receipt confirmation.
              </p>
            </div>

            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                disabled={processingPayment}
                onClick={() => setPendingConfirm(null)}
                className="h-10 px-4 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={processingPayment}
                onClick={handleConfirmEscrowPayment}
                className="h-10 px-5 rounded-xl text-xs font-semibold text-white omni-gradient-bg disabled:opacity-50 cursor-pointer"
              >
                {processingPayment ? 'Locking Escrow...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
