import React, { useEffect, useState } from 'react'
import { ArrowRight, Bot, Compass, Cpu, Landmark, ShieldAlert, ShoppingBag, Wallet } from 'lucide-react'
import { useOmni } from '../context/OmniContext'
import { TRANSLATIONS } from '../data/i18n'

export const OnboardingModal: React.FC = () => {
  const { settings } = useOmni()
  const t = TRANSLATIONS[settings.language]
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    try {
      const seen = localStorage.getItem('omni_hub_onboarded_v1')
      if (!seen) setVisible(true)
    } catch {
      // ignore
    }
  }, [])

  const dismiss = () => {
    setVisible(false)
    try {
      localStorage.setItem('omni_hub_onboarded_v1', '1')
    } catch {
      // ignore
    }
  }

  if (!visible) return null

  const highlights = [
    { icon: Compass, title: 'Omni Explorer', desc: 'Live Horizon ledger feed & human-language translator' },
    { icon: Landmark, title: 'Omni Bank', desc: 'Username transfers, QR invoices & lockup yield' },
    { icon: ShoppingBag, title: 'Omni Market', desc: 'Escrow-protected ecosystem commerce' },
    { icon: Bot, title: 'Omni AI', desc: 'Gemini-powered scam audit & tx explainer' },
    { icon: Cpu, title: 'Omni Node', desc: 'Live validator leaderboard & telemetry gauges' },
    { icon: Wallet, title: 'Omni Wallet', desc: 'Unified Mainnet, Testnet & Lockup control' },
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <div className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/15 p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#22d3ee]">Welcome to the ecosystem platform</p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold omni-gradient-text">
            OMNI HUB — One Hub for All
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {t.heroSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {highlights.map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 flex items-start gap-3"
            >
              <Icon className="h-4 w-4 text-[#a855f7] mt-0.5 shrink-0" />
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{title}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{desc}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3 text-xs text-amber-800 dark:text-amber-200">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-amber-500" />
          <div className="space-y-1">
            <p className="font-semibold">{t.securityWarning}</p>
            <p className="text-amber-700/80 dark:text-amber-200/80">{t.disclaimer}</p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={dismiss}
            className="px-4 py-2 text-sm text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
          >
            Skip
          </button>
          <button
            type="button"
            onClick={dismiss}
            className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white omni-gradient-bg flex items-center gap-2 hover:opacity-95 cursor-pointer"
          >
            <span>Enter OMNI HUB</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
