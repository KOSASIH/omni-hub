import React, { useState } from 'react'
import {
  BadgeCheck,
  BookOpen,
  Bot,
  Code2,
  Compass,
  Cpu,
  Flame,
  HandCoins,
  HelpCircle,
  Landmark,
  LayoutDashboard,
  MapPin,
  Menu,
  MessagesSquare,
  QrCode,
  Scale,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Store,
  Trophy,
  User,
  UserCheck,
  Vault,
  Wallet,
  X,
} from 'lucide-react'
import { useOmni } from '../context/OmniContext'
import { TRANSLATIONS } from '../data/i18n'
import { safeFetchJson } from '../lib/safeFetch'
import type { ModuleId } from '../types/omni'
import AuthModal from './AuthModal'

const PRIMARY_NAV: Array<{
  id: ModuleId
  icon: React.ComponentType<{ className?: string }>
}> = [
  { id: 'dashboard', icon: LayoutDashboard },
  { id: 'explorer', icon: Compass },
  { id: 'bank', icon: Landmark },
  { id: 'staking', icon: Vault },
  { id: 'market', icon: ShoppingBag },
  { id: 'ai', icon: Bot },
  { id: 'node', icon: Cpu },
  { id: 'wallet', icon: Wallet },
  { id: 'payqr', icon: QrCode },
]

const MOBILE_BOTTOM_NAV = PRIMARY_NAV.filter((item) => item.id !== 'staking' && item.id !== 'payqr')

const SECONDARY_NAV: Array<{
  id: ModuleId
  icon: React.ComponentType<{ className?: string }>
}> = [
  { id: 'merchant', icon: Store },
  { id: 'disputes', icon: Scale },
  { id: 'lending', icon: HandCoins },
  { id: 'pioneermap', icon: MapPin },
  { id: 'social', icon: Flame },
  { id: 'quests', icon: Trophy },
  { id: 'globalchat', icon: MessagesSquare },
  { id: 'devhub', icon: Code2 },
  { id: 'whitepaper', icon: BookOpen },
]

const PROFILE_NAV: Array<{
  id: ModuleId
  icon: React.ComponentType<{ className?: string }>
}> = [
  { id: 'profile', icon: User },
  { id: 'kyc', icon: BadgeCheck },
  { id: 'settings', icon: Settings },
  { id: 'about', icon: HelpCircle },
]

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    activeModule,
    setActiveModule,
    network,
    setNetwork,
    openAccountInExplorer,
    openTxInExplorer,
    session,
    settings,
    toasts,
    dismissToast,
    notify,
    wsConnected,
  } = useOmni()

  const t = TRANSLATIONS[settings.language]
  const [searchInput, setSearchInput] = useState('')
  const [searching, setSearching] = useState(false)
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const handleGlobalSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    const q = searchInput.trim()
    if (!q) return
    setSearching(true)
    try {
      const res = await safeFetchJson<{ kind: 'tx' | 'account'; value: string; handle?: string }>(
        `/api/horizon/search?q=${encodeURIComponent(q)}&network=${network}`
      )
      if (!res.ok || !res.data) {
        notify(res.error || 'No matching wallet, transaction, or username found.', 'error')
        return
      }
      if (res.data.kind === 'tx') {
        openTxInExplorer(res.data.value)
        notify('Loaded transaction details in Explorer.', 'info')
      } else if (res.data.kind === 'account') {
        openAccountInExplorer(res.data.value)
        notify(
          `Loaded account ${res.data.handle || res.data.value.slice(0, 8)} in Explorer.`,
          'info'
        )
      }
      setSearchInput('')
    } finally {
      setSearching(false)
    }
  }

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900 dark:bg-[#0a0a12] dark:text-slate-100">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f0f19] z-30">
        <div className="h-16 px-6 flex items-center gap-3 border-b border-slate-200 dark:border-white/10">
          <div className="h-8 w-8 rounded-lg omni-gradient-bg flex items-center justify-center shrink-0">
            <ShieldCheck className="h-4 w-4 text-white" />
          </div>
          <span className="font-display text-lg font-bold tracking-tight omni-gradient-text whitespace-nowrap">
            OMNI HUB
          </span>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Main modules">
          {PRIMARY_NAV.map(({ id, icon: Icon }) => {
            const active = activeModule === id
            return (
              <button
                key={id}
                onClick={() => setActiveModule(id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#a855f7]/20 to-[#22d3ee]/15 text-slate-900 dark:text-white border border-[#a855f7]/35'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white border border-transparent'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? 'text-[#22d3ee]' : 'text-slate-400 dark:text-slate-500'
                  }`}
                />
                <span>{t.nav[id]}</span>
              </button>
            )
          })}

          <div className="pt-4 mt-4 border-t border-slate-200 dark:border-white/10 space-y-1">
            {SECONDARY_NAV.map(({ id, icon: Icon }) => {
              const active = activeModule === id
              return (
                <button
                  key={id}
                  onClick={() => setActiveModule(id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-[#a855f7]/20 to-[#22d3ee]/15 text-slate-900 dark:text-white border border-[#a855f7]/35'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white border border-transparent'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? 'text-[#22d3ee]' : 'text-slate-400 dark:text-slate-500'
                    }`}
                  />
                  <span>{t.nav[id]}</span>
                </button>
              )
            })}
          </div>

          <div className="pt-4 mt-4 border-t border-slate-200 dark:border-white/10 space-y-1">
            <p className="px-3.5 pb-1 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
              Profile
            </p>
            {PROFILE_NAV.map(({ id, icon: Icon }) => {
              const active = activeModule === id
              return (
                <button
                  key={id}
                  onClick={() => setActiveModule(id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-[#a855f7]/20 to-[#22d3ee]/15 text-slate-900 dark:text-white border border-[#a855f7]/35'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white border border-transparent'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? 'text-[#22d3ee]' : 'text-slate-400 dark:text-slate-500'
                    }`}
                  />
                  <span>{t.nav[id]}</span>
                </button>
              )
            })}
          </div>
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-white/10 text-xs text-slate-500 dark:text-slate-400 space-y-2">
          <div className="flex items-center justify-between">
            <span>Stream</span>
            <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300">
              {wsConnected ? 'Live WS' : 'Polling 10s'}
            </span>
          </div>
          <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-500">
            Built by KOSASIH · PiOS License
          </p>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar (Single Row, 3 Zones) */}
        <header className="sticky top-0 z-20 h-16 px-4 sm:px-6 border-b border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#0a0a12]/90 backdrop-blur-md flex items-center justify-between gap-4 sm:gap-8">
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open all modules menu"
              className="lg:hidden h-9 w-9 rounded-xl bg-slate-100 dark:bg-[#16161f] border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="lg:hidden font-display text-base font-bold omni-gradient-text whitespace-nowrap">
              OMNI HUB
            </span>
            <span className="hidden lg:inline font-display text-base font-semibold text-slate-900 dark:text-white whitespace-nowrap">
              {t.nav[activeModule]}
            </span>
          </div>

          <form onSubmit={handleGlobalSearch} className="flex-1 max-w-xl">
            <div className="relative flex items-center">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 pointer-events-none" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={t.searchPlaceholder}
                aria-label="Global search"
                className="w-full h-10 pl-9 pr-20 rounded-xl text-sm bg-slate-100 dark:bg-[#16161f] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#a855f7]"
              />
              <button
                type="submit"
                disabled={searching}
                className="absolute right-1.5 px-3 py-1 rounded-lg text-xs font-medium text-white omni-gradient-bg hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
              >
                {searching ? '...' : 'Go'}
              </button>
            </div>
          </form>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden sm:flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-[#16161f] border border-slate-200 dark:border-white/10">
              <button
                type="button"
                onClick={() => setNetwork('mainnet')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  network === 'mainnet'
                    ? 'bg-white dark:bg-[#232333] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Mainnet
              </button>
              <button
                type="button"
                onClick={() => setNetwork('testnet')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  network === 'testnet'
                    ? 'bg-white dark:bg-[#232333] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Testnet
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                session.authenticated ? setActiveModule('profile') : setAuthModalOpen(true)
              }
              title={session.authenticated ? 'Open My Profile' : 'Sign In'}
              className="h-9 px-3.5 rounded-xl text-xs font-medium bg-slate-900 text-white dark:bg-[#16161f] dark:border dark:border-white/15 dark:hover:border-[#22d3ee]/50 flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserCheck className="h-3.5 w-3.5 text-[#22d3ee]" />
              <span>{session.authenticated ? session.username : 'Sign In'}</span>
            </button>
          </div>
        </header>

        {/* Page Viewport */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>

        {/* Footer with required legal disclaimer */}
        <footer className="border-t border-slate-200 dark:border-white/10 px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-6 text-xs text-slate-500 dark:text-slate-400">
          <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="max-w-3xl leading-relaxed">{t.disclaimer}</p>
            <div className="flex items-center gap-4 shrink-0">
              <button
                type="button"
                onClick={() => setActiveModule('whitepaper')}
                className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap cursor-pointer"
              >
                {t.nav.whitepaper}
              </button>
              <button
                type="button"
                onClick={() => setActiveModule('devhub')}
                className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap cursor-pointer"
              >
                {t.nav.devhub}
              </button>
              <button
                type="button"
                onClick={() => setActiveModule('settings')}
                className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap cursor-pointer"
              >
                {t.nav.settings}
              </button>
              <button
                type="button"
                onClick={() => setActiveModule('about')}
                className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap cursor-pointer"
              >
                {t.nav.about}
              </button>
            </div>
          </div>
        </footer>
      </div>

      {/* Mobile Bottom Navigation (7 modules, <= 15% viewport height) */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-white/95 dark:bg-[#0f0f19]/95 backdrop-blur-md border-t border-slate-200 dark:border-white/10 grid grid-cols-7 px-1"
        aria-label="Mobile navigation"
      >
        {MOBILE_BOTTOM_NAV.map(({ id, icon: Icon }) => {
          const active = activeModule === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveModule(id)}
              className={`flex flex-col items-center justify-center gap-1 min-h-[44px] text-[10px] font-medium transition-colors cursor-pointer ${
                active
                  ? 'text-[#a855f7] dark:text-[#22d3ee]'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span className="truncate max-w-[48px]">{t.nav[id]}</span>
            </button>
          )
        })}
      </nav>

      {/* Floating Quick AI Launcher (when not on AI module) */}
      {activeModule !== 'ai' && (
        <button
          type="button"
          onClick={() => setActiveModule('ai')}
          aria-label="Open OMNI AI Assistant"
          className="fixed bottom-20 lg:bottom-6 right-5 z-30 h-12 px-4 rounded-2xl omni-gradient-bg text-white text-sm font-semibold shadow-lg shadow-[#a855f7]/25 flex items-center gap-2 hover:opacity-95 transition-opacity cursor-pointer"
        >
          <Bot className="h-4 w-4" />
          <span className="hidden sm:inline">OMNI AI</span>
        </button>
      )}

      {/* Toast Notifications */}
      <div className="fixed top-20 right-4 z-50 space-y-2 max-w-sm w-full pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start justify-between gap-3 px-4 py-3 rounded-xl border text-sm shadow-lg ${
              toast.tone === 'error'
                ? 'bg-red-950/95 border-red-500/40 text-red-100'
                : toast.tone === 'info'
                  ? 'bg-slate-900/95 border-[#22d3ee]/40 text-slate-100'
                  : 'bg-slate-900/95 border-emerald-500/40 text-emerald-100'
            }`}
          >
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="text-slate-400 hover:text-white shrink-0 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-white dark:bg-[#0f0f19] border-r border-slate-200 dark:border-white/10 h-full p-5 flex flex-col justify-between z-10 overflow-y-auto">
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/10">
                <span className="font-display text-lg font-bold omni-gradient-text">OMNI HUB</span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation drawer"
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="space-y-1">
                {[...PRIMARY_NAV, ...SECONDARY_NAV, ...PROFILE_NAV].map(({ id, icon: Icon }) => {
                  const active = activeModule === id
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setActiveModule(id)
                        setMobileMenuOpen(false)
                      }}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium cursor-pointer ${
                        active
                          ? 'bg-gradient-to-r from-[#a855f7]/20 to-[#22d3ee]/15 text-slate-900 dark:text-white border border-[#a855f7]/35'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <Icon className={`h-4 w-4 ${active ? 'text-[#22d3ee]' : ''}`} />
                      <span>{t.nav[id]}</span>
                    </button>
                  )
                })}
              </div>
            </div>
            <p className="text-[11px] text-slate-500 pt-4 border-t border-slate-200 dark:border-white/10">
              Built by KOSASIH · PiOS License
            </p>
          </div>
        </div>
      )}

      {authModalOpen && <AuthModal onClose={() => setAuthModalOpen(false)} />}
    </div>
  )
}
