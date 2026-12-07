import React, { useState } from 'react'
import {
  Bell,
  Eye,
  EyeOff,
  Fingerprint,
  Globe,
  KeyRound,
  Lock,
  LogOut,
  Moon,
  Palette,
  Phone,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sun,
  Type,
  UserCheck,
} from 'lucide-react'
import AuthModal from '../components/AuthModal'
import { useOmni } from '../context/OmniContext'
import { TRANSLATIONS } from '../data/i18n'
import { safeFetchJson } from '../lib/safeFetch'
import type { UserSession } from '../types/omni'

const DEMO_RECOVERY_PHRASE =
  'purple orbit pioneer vault bandung escrow trust horizon node meridian twenty secure'

export const Settings: React.FC = () => {
  const {
    session,
    setSession,
    userProfile,
    updateUserProfile,
    settings,
    updateSettings,
    setActiveModule,
    notify,
  } = useOmni()
  const t = TRANSLATIONS[settings.language]

  const [authOpen, setAuthOpen] = useState(false)
  const [usernameInput, setUsernameInput] = useState(session.username || userProfile.username)
  const [emailInput, setEmailInput] = useState(session.email)
  const [phoneInput, setPhoneInput] = useState(settings.security.phone)
  const [passwordInput, setPasswordInput] = useState('')
  const [showPhrase, setShowPhrase] = useState(false)

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault()
    const cleanHandle = usernameInput.trim().startsWith('@')
      ? usernameInput.trim()
      : `@${usernameInput.trim() || 'kosasih'}`

    updateUserProfile({ username: cleanHandle })
    updateSettings({
      security: {
        ...settings.security,
        phone: phoneInput.trim() || settings.security.phone,
      },
    })

    const res = await safeFetchJson<UserSession>('/api/auth/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        method: session.method,
        username: cleanHandle.replace(/^@/, ''),
        email: emailInput.trim() || session.email,
        authenticated: true,
      }),
    })

    if (res.ok && res.data) {
      setSession(res.data)
    } else {
      setSession((prev) => ({
        ...prev,
        username: cleanHandle,
        email: emailInput.trim() || prev.email,
      }))
    }

    if (passwordInput.trim()) {
      setPasswordInput('')
    }
    notify('Settings Saved')
  }

  const handleLogout = async () => {
    const res = await safeFetchJson<UserSession>('/api/auth/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ authenticated: false }),
    })
    if (res.ok && res.data) {
      setSession(res.data)
    } else {
      setSession((prev) => ({ ...prev, authenticated: false }))
    }
    notify('Logged out of OMNI HUB session.', 'info')
  }

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Page Header */}
      <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#22d3ee]">Pengaturan Akun, Tema &amp; Keamanan</p>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Settings
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            All changes save instantly across your profile, Pioneer ID Card, and live hub modules.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveModule('profile')}
            className="h-10 px-4 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-200 cursor-pointer"
          >
            View My Profile
          </button>
          <button
            type="button"
            onClick={() => setAuthOpen(true)}
            className="h-10 px-4 rounded-xl text-xs font-semibold text-white omni-gradient-bg cursor-pointer"
          >
            Manage Session
          </button>
        </div>
      </section>

      {/* 1. ACCOUNT SECTION */}
      <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <UserCheck className="h-4 w-4 text-[#22d3ee]" />
            <span>Account Settings</span>
          </h2>
          <span className="text-xs font-mono text-slate-500">
            {session.authenticated ? `Active: ${session.username}` : 'Signed Out'}
          </span>
        </div>

        <form onSubmit={handleSaveAccount} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                Change Username
              </label>
              <input
                type="text"
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                className="w-full h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-[#a855f7]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                Change Email
              </label>
              <input
                type="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                className="w-full h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-[#a855f7]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                Change Password
              </label>
              <input
                type="password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Enter new password (optional)"
                className="w-full h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-[#a855f7]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1 flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5 text-[#22d3ee]" />
                <span>Link Phone</span>
              </label>
              <input
                type="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="+62 812-xxxx-xxxx"
                className="w-full h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-[#a855f7]"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="h-10 px-5 rounded-xl text-xs font-semibold text-white omni-gradient-bg cursor-pointer"
            >
              Save Account Changes
            </button>
          </div>
        </form>
      </section>

      {/* 2. APPEARANCE SECTION */}
      <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-5">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Palette className="h-4 w-4 text-[#a855f7]" />
          <span>Appearance</span>
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Theme */}
          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Theme</p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'dark', label: 'Dark', icon: Moon },
                  { id: 'light', label: 'Light', icon: Sun },
                  { id: 'purple', label: 'Purple', icon: Sparkles },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    updateSettings({ theme: id })
                    notify('Settings Saved')
                  }}
                  className={`h-10 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 cursor-pointer ${
                    settings.theme === id
                      ? 'omni-gradient-bg text-white border-transparent'
                      : 'bg-slate-50 dark:bg-[#0f0f19] border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Language */}
          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
              <Globe className="h-3.5 w-3.5 text-[#22d3ee]" />
              <span>Language</span>
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  updateSettings({ language: 'id' })
                  notify('Settings Saved')
                }}
                className={`h-10 rounded-xl text-xs font-semibold border cursor-pointer ${
                  settings.language === 'id'
                    ? 'omni-gradient-bg text-white border-transparent'
                    : 'bg-slate-50 dark:bg-[#0f0f19] border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300'
                }`}
              >
                Indonesia
              </button>
              <button
                type="button"
                onClick={() => {
                  updateSettings({ language: 'en' })
                  notify('Settings Saved')
                }}
                className={`h-10 rounded-xl text-xs font-semibold border cursor-pointer ${
                  settings.language === 'en'
                    ? 'omni-gradient-bg text-white border-transparent'
                    : 'bg-slate-50 dark:bg-[#0f0f19] border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300'
                }`}
              >
                English
              </button>
            </div>
          </div>

          {/* Font Size */}
          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
              <Type className="h-3.5 w-3.5 text-emerald-400" />
              <span>Font Size</span>
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'small', label: 'Small' },
                  { id: 'medium', label: 'Medium' },
                  { id: 'large', label: 'Large' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    updateSettings({ fontSize: item.id })
                    notify('Settings Saved')
                  }}
                  className={`h-10 rounded-xl text-xs font-semibold border cursor-pointer ${
                    settings.fontSize === item.id
                      ? 'omni-gradient-bg text-white border-transparent'
                      : 'bg-slate-50 dark:bg-[#0f0f19] border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. NOTIFICATIONS SECTION */}
      <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Bell className="h-4 w-4 text-[#a855f7]" />
          <span>Notifications</span>
        </h2>

        <div className="divide-y divide-slate-200 dark:divide-white/5">
          {[
            {
              key: 'escrowAlerts' as const,
              title: 'Escrow Alerts',
              desc: 'Notifikasi saat Escrow Funded, Seller Shipped, Dispute Freeze, atau Funds Released.',
            },
            {
              key: 'chat' as const,
              title: 'Chat Messages',
              desc: 'Pesan baru di Escrow Order Chat dan Global Chat Rooms.',
            },
            {
              key: 'rewards' as const,
              title: 'Rewards & Quest Milestones',
              desc: 'Daily Login Streak, bonus Quest, dan klaim reward OMNI Bank.',
            },
            {
              key: 'priceAlert' as const,
              title: 'Price Alert',
              desc: 'Peringatan pergerakan harga ekosistem Pi & tren volume marketplace.',
            },
            {
              key: 'liveTransactions' as const,
              title: 'Live Horizon Transaction Feed',
              desc: 'Show live toast updates for confirmed transfers and QR invoices.',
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
                  onClick={() => {
                    updateSettings({
                      notifications: {
                        ...settings.notifications,
                        [item.key]: !enabled,
                      },
                    })
                    notify('Settings Saved')
                  }}
                  className={`w-12 h-6 rounded-full transition-colors relative shrink-0 cursor-pointer flex items-center ${
                    enabled ? 'bg-[#a855f7]' : 'bg-slate-300 dark:bg-white/15'
                  }`}
                >
                  <span
                    className={`block h-4 w-4 rounded-full bg-white transition-transform ${
                      enabled ? 'translate-x-7' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            )
          })}
        </div>
      </section>

      {/* 4. SECURITY SECTION */}
      <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-5">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Lock className="h-4 w-4 text-[#22d3ee]" />
          <span>Security</span>
        </h2>

        <div className="divide-y divide-slate-200 dark:divide-white/5">
          {/* 2FA Toggle */}
          <div className="py-3.5 first:pt-0 flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <ShieldCheck className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-white">
                  Two-Factor Authentication (2FA)
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Wajibkan verifikasi dua langkah untuk penarikan OMNI Bank &amp; pelepasan Escrow.
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.security.twoFactorEnabled}
              onClick={() => {
                updateSettings({
                  security: {
                    ...settings.security,
                    twoFactorEnabled: !settings.security.twoFactorEnabled,
                  },
                })
                notify('Settings Saved')
              }}
              className={`w-12 h-6 rounded-full transition-colors relative shrink-0 cursor-pointer flex items-center ${
                settings.security.twoFactorEnabled
                  ? 'bg-emerald-500'
                  : 'bg-slate-300 dark:bg-white/15'
              }`}
            >
              <span
                className={`block h-4 w-4 rounded-full bg-white transition-transform ${
                  settings.security.twoFactorEnabled ? 'translate-x-7' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Biometric Toggle */}
          <div className="py-3.5 flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Fingerprint className="h-4 w-4 text-[#22d3ee] mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-white">
                  Biometric Lock
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Aktifkan sidik jari / Face ID saat konfirmasi QR Pay dan Staking Vault.
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.security.biometricEnabled}
              onClick={() => {
                updateSettings({
                  security: {
                    ...settings.security,
                    biometricEnabled: !settings.security.biometricEnabled,
                  },
                })
                notify('Settings Saved')
              }}
              className={`w-12 h-6 rounded-full transition-colors relative shrink-0 cursor-pointer flex items-center ${
                settings.security.biometricEnabled
                  ? 'bg-[#22d3ee]'
                  : 'bg-slate-300 dark:bg-white/15'
              }`}
            >
              <span
                className={`block h-4 w-4 rounded-full bg-white transition-transform ${
                  settings.security.biometricEnabled ? 'translate-x-7' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Recovery Phrase (Blurred until clicked) */}
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-amber-400" />
              <span className="text-sm font-semibold text-slate-900 dark:text-white">
                Show Recovery Phrase (Simulation Backup)
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowPhrase((prev) => !prev)}
              className="h-8 px-3 rounded-lg text-xs font-semibold bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 flex items-center gap-1.5 cursor-pointer"
            >
              {showPhrase ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              <span>{showPhrase ? 'Hide Phrase' : 'Show Recovery Phrase'}</span>
            </button>
          </div>

          <div
            className={`p-3 rounded-lg bg-slate-900/90 text-cyan-200 font-mono text-xs tracking-wide select-none transition-all ${
              showPhrase ? 'blur-0' : 'blur-sm'
            }`}
          >
            {DEMO_RECOVERY_PHRASE}
          </div>

          <p className="text-[11px] text-amber-600 dark:text-amber-300 flex items-center gap-1.5">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
            <span>{t.securityWarning}</span>
          </p>
        </div>

        {/* Logout Row */}
        <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-200 dark:border-white/10">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Session Wallet: <span className="font-mono">{session.walletAddress}</span>
          </p>

          <button
            type="button"
            onClick={handleLogout}
            className="h-10 px-4 rounded-xl text-xs font-semibold bg-red-500/10 border border-red-500/35 text-red-500 hover:bg-red-500/20 flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>Logout</span>
          </button>
        </div>
      </section>

      {authOpen && <AuthModal onClose={() => setAuthOpen(false)} />}
    </div>
  )
}

export default Settings
