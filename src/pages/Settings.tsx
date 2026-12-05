import React, { useState } from 'react'
import { Bell, Globe, Moon, ShieldAlert, ShieldCheck, Sun, UserCheck } from 'lucide-react'
import AuthModal from '../components/AuthModal'
import { useOmni } from '../context/OmniContext'
import { TRANSLATIONS } from '../data/i18n'

export const Settings: React.FC = () => {
  const { session, settings, updateSettings, notify } = useOmni()
  const t = TRANSLATIONS[settings.language]
  const [authOpen, setAuthOpen] = useState(false)

  return (
    <div className="space-y-6 max-w-4xl">
      <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-2">
        <p className="text-xs font-medium text-[#22d3ee]">Preferences & Legal Notice</p>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Settings & About OMNI HUB
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Manage your profile authentication mode, interface theme, language, and alert channels.
        </p>
      </section>

      {/* Profile & Auth */}
      <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <UserCheck className="h-4 w-4 text-[#22d3ee]" />
            <span>Pioneer / Email Account</span>
          </h2>
          <p className="text-sm text-slate-700 dark:text-slate-300">
            {session.authenticated
              ? `${session.username} · ${session.email} (${
                  session.method === 'pioneer-sdk' ? 'Pioneer SDK Simulation' : 'Email Auth'
                })`
              : 'Not signed in'}
          </p>
          <p className="text-xs font-mono text-slate-500 break-all">{session.walletAddress}</p>
        </div>

        <button
          type="button"
          onClick={() => setAuthOpen(true)}
          className="h-10 px-4 rounded-xl text-xs font-semibold text-white omni-gradient-bg whitespace-nowrap shrink-0 cursor-pointer"
        >
          Manage Session
        </button>
      </section>

      {/* Appearance & Language */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            {settings.theme === 'dark' ? (
              <Moon className="h-4 w-4 text-[#a855f7]" />
            ) : (
              <Sun className="h-4 w-4 text-amber-500" />
            )}
            <span>Theme Mode</span>
          </h2>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                updateSettings({ theme: 'dark' })
                notify('Switched to Dark Mode', 'info')
              }}
              className={`h-10 rounded-xl text-xs font-semibold border flex items-center justify-center gap-2 cursor-pointer ${
                settings.theme === 'dark'
                  ? 'omni-gradient-bg text-white border-transparent'
                  : 'bg-slate-50 dark:bg-[#0f0f19] border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300'
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
              <span>Dark</span>
            </button>
            <button
              type="button"
              onClick={() => {
                updateSettings({ theme: 'light' })
                notify('Switched to Light Mode', 'info')
              }}
              className={`h-10 rounded-xl text-xs font-semibold border flex items-center justify-center gap-2 cursor-pointer ${
                settings.theme === 'light'
                  ? 'omni-gradient-bg text-white border-transparent'
                  : 'bg-slate-50 dark:bg-[#0f0f19] border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
              <span>Light</span>
            </button>
          </div>
        </section>

        <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <Globe className="h-4 w-4 text-[#22d3ee]" />
            <span>Language</span>
          </h2>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                updateSettings({ language: 'en' })
                notify('Language updated to English', 'info')
              }}
              className={`h-10 rounded-xl text-xs font-semibold border cursor-pointer ${
                settings.language === 'en'
                  ? 'omni-gradient-bg text-white border-transparent'
                  : 'bg-slate-50 dark:bg-[#0f0f19] border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => {
                updateSettings({ language: 'id' })
                notify('Bahasa diperbarui ke Indonesia', 'info')
              }}
              className={`h-10 rounded-xl text-xs font-semibold border cursor-pointer ${
                settings.language === 'id'
                  ? 'omni-gradient-bg text-white border-transparent'
                  : 'bg-slate-50 dark:bg-[#0f0f19] border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300'
              }`}
            >
              Indonesian
            </button>
          </div>
        </section>
      </div>

      {/* Notification Toggles */}
      <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
          <Bell className="h-4 w-4 text-[#a855f7]" />
          <span>Notifications</span>
        </h2>

        <div className="divide-y divide-slate-200 dark:divide-white/5">
          {[
            {
              key: 'liveTransactions' as const,
              title: 'Live Horizon Transaction Feed',
              desc: 'Show toast updates for confirmed transfers and invoices.',
            },
            {
              key: 'escrowAlerts' as const,
              title: 'Marketplace Escrow Milestones',
              desc: 'Alert when escrow orders transition through shipping or release.',
            },
            {
              key: 'nodeDowntime' as const,
              title: 'Node Downtime & Quorum Alerts',
              desc: 'Immediate warning if validator sync drops below threshold.',
            },
          ].map((item) => {
            const enabled = settings.notifications[item.key]
            return (
              <div
                key={item.key}
                className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
              >
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-white">{item.title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{item.desc}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  onClick={() =>
                    updateSettings({
                      notifications: {
                        ...settings.notifications,
                        [item.key]: !enabled,
                      },
                    })
                  }
                  className={`w-11 h-6 rounded-full transition-colors relative shrink-0 cursor-pointer ${
                    enabled ? 'bg-[#a855f7]' : 'bg-slate-300 dark:bg-white/15'
                  }`}
                >
                  <span
                    className={`block h-4 w-4 rounded-full bg-white transition-transform ${
                      enabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            )
          })}
        </div>
      </section>

      {/* About & Required Legal Disclaimer */}
      <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-5 w-5 text-[#22d3ee]" />
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            About OMNI HUB & Legal Disclaimer
          </h2>
        </div>

        <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          {t.disclaimer}
        </p>

        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-200">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-amber-500" />
          <span>{t.securityWarning}</span>
        </div>
      </section>

      {authOpen && <AuthModal onClose={() => setAuthOpen(false)} />}
    </div>
  )
}
