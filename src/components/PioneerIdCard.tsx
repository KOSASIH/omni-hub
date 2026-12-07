import React, { useState } from 'react'
import {
  BadgeCheck,
  CreditCard,
  Download,
  Phone,
  RotateCw,
  Share2,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { useOmni } from '../context/OmniContext'

export const PioneerIdCard: React.FC = () => {
  const { userProfile, session, kycState, notify } = useOmni()
  const [flipped, setFlipped] = useState(false)

  const displayName = userProfile.displayName.trim() || 'Kosasih'
  const username = session.username || userProfile.username || '@kosasih'
  const kycStatus = kycState?.status || 'VERIFIED'
  const trustScore = kycState?.trustScore ?? 98
  const qrPayload = `omni://pioneer/${username}?id=${encodeURIComponent(userProfile.idNumber)}&kyc=${kycStatus}`

  const handleDownloadCard = () => {
    const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="500" viewBox="0 0 840 500">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#3b0764"/>
      <stop offset="50%" stop-color="#6d28d9"/>
      <stop offset="100%" stop-color="#0891b2"/>
    </linearGradient>
  </defs>
  <rect width="840" height="500" rx="28" fill="url(#bg)"/>
  <rect x="28" y="28" width="784" height="444" rx="20" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="2"/>
  <text x="54" y="82" fill="#e0f2fe" font-family="Arial, sans-serif" font-size="24" font-weight="bold" letter-spacing="2">OMNI HUB PIONEER ID</text>
  <text x="640" y="82" fill="#67e8f9" font-family="Arial, sans-serif" font-size="18" font-weight="bold">KYC: ${kycStatus}</text>
  <text x="54" y="165" fill="#cbd5e1" font-family="Arial, sans-serif" font-size="15">NAME</text>
  <text x="54" y="200" fill="#ffffff" font-family="Arial, sans-serif" font-size="34" font-weight="bold">${displayName.toUpperCase()}</text>
  <text x="54" y="250" fill="#cbd5e1" font-family="Arial, sans-serif" font-size="15">USERNAME</text>
  <text x="54" y="280" fill="#a5f3fc" font-family="Arial, sans-serif" font-size="22" font-weight="bold">${username}</text>
  <text x="340" y="250" fill="#cbd5e1" font-family="Arial, sans-serif" font-size="15">CARD ID</text>
  <text x="340" y="280" fill="#ffffff" font-family="monospace" font-size="20" font-weight="bold">${userProfile.idNumber}</text>
  <text x="54" y="340" fill="#cbd5e1" font-family="Arial, sans-serif" font-size="15">LEVEL</text>
  <text x="54" y="370" fill="#fde68a" font-family="Arial, sans-serif" font-size="20" font-weight="bold">${userProfile.level}</text>
  <text x="340" y="340" fill="#cbd5e1" font-family="Arial, sans-serif" font-size="15">TRUST SCORE</text>
  <text x="340" y="370" fill="#ffffff" font-family="Arial, sans-serif" font-size="20" font-weight="bold">${trustScore}/100</text>
  <text x="54" y="432" fill="#e2e8f0" font-family="Arial, sans-serif" font-size="16">Issued: ${userProfile.issuedIn}  |  Valid Until: ${userProfile.validUntil}</text>
</svg>`

    const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `OMNI-Pioneer-ID-${userProfile.idNumber}.svg`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    notify(`Downloaded Pioneer ID Card (${userProfile.idNumber})!`)
  }

  const handleShareCard = async () => {
    const shareText = `OMNI HUB PIONEER ID | ${displayName.toUpperCase()} (${username}) | ID: ${userProfile.idNumber} | Level: ${userProfile.level} | KYC: ${kycStatus} | Trust: ${trustScore}/100`
    try {
      await navigator.clipboard.writeText(shareText)
      notify('Pioneer ID verification card details copied to clipboard!')
    } catch {
      notify('Pioneer ID ready to share: ' + userProfile.idNumber, 'info')
    }
  }

  return (
    <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#22d3ee]">
            <CreditCard className="h-4 w-4" />
            <span>Digital Pioneer Credential</span>
          </div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            PIONEER ID CARD
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Kartu identitas resmi Pioneer terverifikasi untuk Escrow, QR Pay, dan P2P Lending.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFlipped((prev) => !prev)}
            className="h-9 px-3.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-200 hover:border-[#22d3ee]/50 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCw className="h-3.5 w-3.5 text-[#22d3ee]" />
            <span>{flipped ? 'Show Front' : 'Flip Card'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadCard}
            className="h-9 px-3.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-200 hover:border-[#a855f7]/50 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-[#a855f7]" />
            <span>Download ID Card</span>
          </button>

          <button
            type="button"
            onClick={handleShareCard}
            className="h-9 px-3.5 rounded-xl text-xs font-semibold text-white omni-gradient-bg flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>Share ID Card</span>
          </button>
        </div>
      </div>

      {/* Interactive Front / Back KTP-Style Card */}
      <div className="max-w-2xl mx-auto">
        {!flipped ? (
          <div
            className="relative overflow-hidden rounded-3xl p-6 sm:p-7 text-white shadow-2xl border border-white/20"
            style={{
              background:
                'linear-gradient(135deg, #3b0764 0%, #6d28d9 46%, #0284c7 82%, #06b6d4 100%)',
            }}
          >
            {/* Subtle geometric highlight */}
            <div
              className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full opacity-25"
              style={{
                background: 'radial-gradient(circle, #67e8f9 0%, transparent 70%)',
              }}
            />
            <div
              className="pointer-events-none absolute -left-12 -bottom-20 h-56 w-56 rounded-full opacity-25"
              style={{
                background: 'radial-gradient(circle, #c084fc 0%, transparent 70%)',
              }}
            />

            <div className="relative z-10 space-y-5">
              {/* Card Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/20">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center">
                    <ShieldCheck className="h-5 w-5 text-cyan-200" />
                  </div>
                  <div>
                    <p className="font-display text-sm sm:text-base font-bold tracking-wider uppercase">
                      OMNI HUB PIONEER ID
                    </p>
                    <p className="text-[11px] font-mono text-cyan-100/90 tabular-nums">
                      ID: {userProfile.idNumber}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-sky-400/25 border border-sky-200/40 text-white">
                    <BadgeCheck className="h-3.5 w-3.5 text-cyan-200" />
                    KYC: {kycStatus}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-400/20 border border-amber-200/40 text-amber-100">
                    <Sparkles className="h-3 w-3" />
                    {userProfile.level}
                  </span>
                </div>
              </div>

              {/* Card Body */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
                <div className="flex items-center gap-4">
                  <div className="h-24 w-20 rounded-2xl overflow-hidden bg-white/15 border-2 border-white/30 flex items-center justify-center shrink-0 shadow-inner">
                    {userProfile.photoUrl ? (
                      <img
                        src={userProfile.photoUrl}
                        alt={displayName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="text-center">
                        <span className="font-display text-2xl font-bold text-white">
                          {displayName.slice(0, 2).toUpperCase()}
                        </span>
                        <span className="block text-[9px] uppercase tracking-wider text-cyan-100 mt-0.5">
                          Pioneer
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <div>
                      <p className="text-[10px] uppercase tracking-widest text-cyan-100/80">Name</p>
                      <p className="font-display text-xl sm:text-2xl font-bold tracking-wide">
                        {displayName.toUpperCase()}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-x-5 gap-y-1.5 text-xs">
                      <div>
                        <span className="text-[10px] uppercase tracking-wider text-cyan-100/80 block">
                          Username
                        </span>
                        <span className="font-semibold text-cyan-200">{username}</span>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase tracking-wider text-cyan-100/80 block">
                          Trust Score
                        </span>
                        <span className="font-bold tabular-nums text-white">{trustScore}/100</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Small QR Box */}
                <div className="p-2.5 rounded-2xl bg-white text-slate-900 shadow-lg shrink-0 self-end sm:self-center">
                  <QRCodeSVG value={qrPayload} size={76} level="M" />
                </div>
              </div>

              {/* Card Footer */}
              <div className="pt-3 border-t border-white/20 flex flex-wrap items-center justify-between gap-2 text-[11px] text-cyan-50/90">
                <span>
                  Issued: <strong className="text-white">{userProfile.issuedIn}</strong>
                </span>
                <span className="font-mono tabular-nums">
                  Valid Until: <strong className="text-white">{userProfile.validUntil}</strong>
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div
            className="relative overflow-hidden rounded-3xl text-white shadow-2xl border border-white/20"
            style={{
              background:
                'linear-gradient(135deg, #0f172a 0%, #3b0764 55%, #164e63 100%)',
            }}
          >
            {/* Magnetic Strip */}
            <div className="mt-6 h-11 w-full bg-slate-950/90 border-y border-white/10" />

            <div className="p-6 sm:p-7 space-y-5">
              <div className="flex items-center justify-between text-xs text-cyan-200/90">
                <span className="font-display font-bold tracking-wider uppercase">
                  OMNI HUB SECURITY BACK
                </span>
                <span className="font-mono tabular-nums">{userProfile.idNumber}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-xl bg-white/10 border border-white/15 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] text-cyan-200 font-semibold">
                    <Wallet className="h-3.5 w-3.5" />
                    <span>Mainnet Wallet Address</span>
                  </div>
                  <p className="font-mono text-xs break-all text-white leading-relaxed">
                    {session.walletAddress}
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-white/10 border border-white/15 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] text-purple-200 font-semibold">
                    <Phone className="h-3.5 w-3.5" />
                    <span>Emergency Contact</span>
                  </div>
                  <p className="text-xs font-medium text-white leading-relaxed">
                    {userProfile.emergencyContact}
                  </p>
                  <p className="text-[11px] text-slate-300">
                    Location: {userProfile.location} · Joined {userProfile.joined}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/15 text-[11px] text-slate-300">
                <span>Protected by OMNI Escrow Guard &amp; KYC Registry</span>
                <span className="font-semibold text-cyan-200">PiOS Community Verified</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

export default PioneerIdCard
