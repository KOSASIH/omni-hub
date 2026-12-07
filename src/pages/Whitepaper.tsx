import React, { useState } from 'react'
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Coins,
  Download,
  Globe2,
  Map,
  Share2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { useOmni } from '../context/OmniContext'

interface WhitepaperSection {
  id: string
  number: string
  title: string
  subtitle: string
  icon: React.ComponentType<{ className?: string }>
  highlights: string[]
  paragraphs: string[]
}

const WHITEPAPER_SECTIONS: WhitepaperSection[] = [
  {
    id: 'vision',
    number: '01',
    title: 'Vision & Mission',
    subtitle: 'Connect 68M Pioneers in One Trusted Super-Hub',
    icon: Globe2,
    highlights: ['68M+ Global Pioneers', 'Unified Commerce & Banking', 'Bilingual EN + ID'],
    paragraphs: [
      'OMNI HUB unites block exploration, peer-to-peer commerce, programmable banking, staking vaults, lending, and community verification into a single super-app designed for the global Pioneer economy.',
      'Our mission is to empower 68M Pioneers across Indonesia, the Philippines, Nigeria, Vietnam, and worldwide to transact safely without fragmented tools, middleman fees, or opaque trust systems.',
    ],
  },
  {
    id: 'problem',
    number: '02',
    title: 'Problem Statement',
    subtitle: 'Scams, Fragmentation & Zero Native Escrow Protection',
    icon: AlertTriangle,
    highlights: ['Unprotected Direct Transfers', 'Fake Merchant Accounts', 'No On-Hub Dispute Guard'],
    paragraphs: [
      'Historically, P2P Pioneer trading relied on informal social media chats where buyers sent Pi directly without escrow locks—creating high scam exposure and irreversible losses when sellers failed to ship.',
      'Merchants lacked standardized storefronts, verifiable KYC identity cards, unified QR payment URIs, and localized analytics to manage inventory or settle earnings safely.',
    ],
  },
  {
    id: 'solution',
    number: '03',
    title: 'The OMNI Solution',
    subtitle: 'OMNI Escrow + KYC Attestation + OMNI AI Assistant',
    icon: Sparkles,
    highlights: ['4-Step Smart Escrow', 'Blue-Check KYC & Pioneer ID', 'Offline-Resilient OMNI AI'],
    paragraphs: [
      'Every Marketplace order, QR Pay checkout, and P2P loan routes through the 4-step OMNI Escrow pipeline: Funded -> Shipped -> Buyer Confirmed -> Released, with instant Freeze & Dispute Center escalation.',
      'Verified KYC badges, Trust Scores (0-100), Digital Pioneer ID Cards, and OMNI AI safety checks give buyers real-time fraud protection before confirming any transaction.',
    ],
  },
  {
    id: 'tokenomics',
    number: '04',
    title: 'Tokenomics & Yield Architecture',
    subtitle: 'OMNI Bank, Staking 14.2% APY & Rewards Economy',
    icon: Coins,
    highlights: ['14.2% APY 12-Month Vault', '0.5 Pi Daily Streak', 'Escrow-Backed P2P Credit'],
    paragraphs: [
      'OMNI Bank supports instant Testnet/Mainnet transfers, QR invoices, and programmable Staking Vaults across three lockup tiers: 1 Month (5.0% APY), 6 Months (9.8% APY), and 12 Months (14.2% APY).',
      'Circulating velocity is balanced by voluntary lockup vaults, Quest & Streak incentives (2 Pi first escrow, 5 Pi top seller milestones), and collateralized P2P lending backed by Pioneer Trust Scores.',
    ],
  },
  {
    id: 'roadmap',
    number: '05',
    title: 'Ecosystem Roadmap',
    subtitle: 'v1 through v6 Complete — Vercel Production Launch Next',
    icon: Map,
    highlights: ['v1-v3 Core, Escrow & AI', 'v4-v5 Staking, KYC & QR Pay', 'v6 Whitepaper & Vercel Deploy'],
    paragraphs: [
      'v1-v3 delivered Horizon Explorer, OMNI Bank, Market Escrow, Dispute Center, Merchant Dashboard Pro, OMNI AI Offline Smart Mode, P2P Lending, and the global Pioneer Map.',
      'v4-v6 completed Staking Vault, Social Feed, Rewards Quest, KYC Verification, Global Chat, OMNI Pay QR Scanner, Whitepaper, Full Profile, Digital Pioneer ID Card, and Settings—ready for Vercel production deployment.',
    ],
  },
  {
    id: 'security',
    number: '06',
    title: 'Security & Trust Model',
    subtitle: 'Escrow Vault, Dispute Guard, 2FA & Non-Custodial Caution',
    icon: ShieldCheck,
    highlights: ['Frozen Dispute Vaults', '2FA & Biometric Lock', 'Zero Seed Phrase Transmission'],
    paragraphs: [
      'When a buyer opens a dispute inside an active Escrow order, funds lock into DISPUTED - Under Review status and cannot be released until evidence is reviewed by Dispute Center governance.',
      'OMNI HUB operates as an independent community toolkit under PiOS standards and never asks for, transmits, or stores private passphrases in plain network traffic.',
    ],
  },
]

export const Whitepaper: React.FC = () => {
  const { notify } = useOmni()
  const [activeSectionId, setActiveSectionId] = useState<string>('vision')

  const handleDownloadPdf = () => {
    const htmlDoc = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>OMNI HUB v6 Whitepaper</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; max-width: 820px; margin: 40px auto; color: #0f172a; line-height: 1.6; padding: 0 20px; }
    h1 { color: #5b21b6; margin-bottom: 4px; }
    .meta { color: #475569; font-size: 14px; margin-bottom: 28px; border-bottom: 2px solid #e2e8f0; padding-bottom: 12px; }
    section { margin-bottom: 24px; padding: 16px; border: 1px solid #e2e8f0; border-radius: 12px; }
    h2 { color: #0e7490; margin: 0 0 6px; font-size: 18px; }
    .sub { font-weight: 600; color: #334155; font-size: 14px; margin-bottom: 8px; }
  </style>
</head>
<body>
  <h1>Whitepaper - OMNI HUB v6</h1>
  <div class="meta">Author: Kosasih (Bandung, Indonesia) · Version 6.0 · Community Ecosystem Whitepaper</div>
  ${WHITEPAPER_SECTIONS.map(
    (sec) => `<section>
      <h2>${sec.number}. ${sec.title}</h2>
      <div class="sub">${sec.subtitle}</div>
      ${sec.paragraphs.map((p) => `<p>${p}</p>`).join('')}
    </section>`
  ).join('\n')}
</body>
</html>`

    const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'OMNI-HUB-v6-Whitepaper.html'
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    notify('Whitepaper PDF/Printable package downloaded (OMNI-HUB-v6-Whitepaper.html)!')
  }

  const handleShareWhitepaper = async () => {
    const summary =
      'OMNI HUB v6 Whitepaper — Connecting 68M Pioneers with Escrow, KYC ID Cards, 14.2% APY Staking, P2P Lending & OMNI AI.'
    try {
      await navigator.clipboard.writeText(summary)
      notify('Whitepaper link & summary copied to clipboard!')
    } catch {
      notify('Share ready: OMNI HUB v6 Whitepaper', 'info')
    }
  }

  const scrollToSection = (id: string) => {
    setActiveSectionId(id)
    const el = document.getElementById(`wp-${id}`)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#22d3ee]">
            <BookOpen className="h-4 w-4" />
            <span>Official Technical &amp; Ecosystem Whitepaper · Edition 6.0</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Whitepaper - OMNI HUB v6
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Arsitektur lengkap ekosistem OMNI HUB untuk menghubungkan 68 juta Pioneer dengan Escrow
            anti-scam, KYC Pioneer ID Card, Staking 14.2% APY, dan OMNI AI.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="h-11 px-5 rounded-xl text-xs font-semibold text-white omni-gradient-bg flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
          >
            <Download className="h-4 w-4" />
            <span>Download Whitepaper PDF</span>
          </button>

          <button
            type="button"
            onClick={handleShareWhitepaper}
            className="h-11 px-4 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-200 hover:border-[#22d3ee]/50 flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Share2 className="h-4 w-4 text-[#22d3ee]" />
            <span>Share Whitepaper</span>
          </button>
        </div>
      </section>

      {/* Quick Section Navigator */}
      <div className="flex flex-wrap items-center gap-2">
        {WHITEPAPER_SECTIONS.map((sec) => {
          const active = activeSectionId === sec.id
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => scrollToSection(sec.id)}
              className={`h-9 px-3.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'omni-gradient-bg text-white border-transparent'
                  : 'bg-white dark:bg-[#16161f] border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-[#a855f7]/50'
              }`}
            >
              {sec.number}. {sec.title}
            </button>
          )
        })}
      </div>

      {/* 6 Structured Whitepaper Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {WHITEPAPER_SECTIONS.map((sec) => {
          const Icon = sec.icon
          return (
            <article
              key={sec.id}
              id={`wp-${sec.id}`}
              onClick={() => setActiveSectionId(sec.id)}
              className={`rounded-2xl bg-white dark:bg-[#16161f] border p-6 space-y-4 transition-colors ${
                activeSectionId === sec.id
                  ? 'border-[#a855f7]/60'
                  : 'border-slate-200 dark:border-white/10'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl omni-gradient-bg text-white flex items-center justify-center shrink-0">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="text-[11px] font-mono font-bold text-[#22d3ee]">
                      SECTION {sec.number}
                    </span>
                    <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      {sec.title}
                    </h2>
                  </div>
                </div>
              </div>

              <p className="text-sm font-semibold text-[#a855f7] dark:text-[#c084fc]">
                {sec.subtitle}
              </p>

              <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {sec.paragraphs.map((text, idx) => (
                  <p key={idx}>{text}</p>
                ))}
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-white/10 flex flex-wrap gap-2">
                {sec.highlights.map((item) => (
                  <span
                    key={item}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200"
                  >
                    <CheckCircle2 className="h-3 w-3 text-[#22d3ee]" />
                    <span>{item}</span>
                  </span>
                ))}
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}

export default Whitepaper
