import React from 'react'
import { motion } from 'framer-motion'
import {
  Activity,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Cpu,
  Globe,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Store,
  Users,
} from 'lucide-react'
import { useOmni } from '../context/OmniContext'
import { TRANSLATIONS } from '../data/i18n'

const TRENDING_WALLETS = [
  {
    handle: '@kosasih',
    address: 'GCKOSASIH7XOMNIHUB88MAINNETVALIDATOR991A',
    role: 'Core Ecosystem Builder',
    volume24h: '4,820 Pi',
    trustScore: 98,
  },
  {
    handle: '@budi',
    address: 'GBUDIPAY88MARKETPLACEESCROWNODE772B',
    role: 'Verified Escrow Merchant',
    volume24h: '3,190 Pi',
    trustScore: 95,
  },
  {
    handle: '@siti',
    address: 'GSITINUR99COFFEEARTISANMERCHANT441C',
    role: 'Artisan Coffee Roaster',
    volume24h: '1,640 Pi',
    trustScore: 96,
  },
  {
    handle: '@alex',
    address: 'GALEX11CLOUDNODEDEVOPS904F',
    role: 'RPC Infrastructure Lead',
    volume24h: '2,915 Pi',
    trustScore: 97,
  },
]

const TOP_VALIDATORS = [
  { name: 'Garuda Supernode ID-01', city: 'Jakarta, ID', uptime: '99.98%', score: 99.4 },
  { name: 'Nusantara Core Mesh', city: 'Surabaya, ID', uptime: '99.94%', score: 98.8 },
  { name: 'Helvetia Quorum Vault', city: 'Zurich, CH', uptime: '99.97%', score: 98.7 },
  { name: 'SGX Horizon Relay', city: 'Singapore, SG', uptime: '99.95%', score: 97.6 },
]

export const Dashboard: React.FC = () => {
  const {
    overview,
    overviewLoading,
    refreshOverview,
    network,
    setActiveModule,
    openTxInExplorer,
    openAccountInExplorer,
    settings,
  } = useOmni()

  const t = TRANSLATIONS[settings.language]

  const quickActions = [
    { label: 'Send', icon: ArrowUpRight, action: () => setActiveModule('wallet') },
    { label: 'Receive', icon: ArrowDownLeft, action: () => setActiveModule('wallet') },
    { label: 'Buy', icon: ShoppingBag, action: () => setActiveModule('market') },
    { label: 'Sell', icon: Store, action: () => setActiveModule('market') },
    { label: 'Check Wallet', icon: ShieldCheck, action: () => setActiveModule('explorer') },
  ]

  const stats = [
    {
      label: 'Total Pioneers',
      value: overview?.stats.totalPioneers || '68M+',
      sub: 'Global community reach',
      icon: Users,
    },
    {
      label: 'Mainnet Status',
      value: overview?.stats.mainnetStatus || 'Live',
      sub: overview?.latestLedger
        ? `Ledger #${overview.latestLedger.sequence.toLocaleString()}`
        : 'Synchronizing Horizon',
      icon: Globe,
    },
    {
      label: 'Transactions Today',
      value: overview ? overview.stats.txToday.toLocaleString() : '—',
      sub: `${network === 'mainnet' ? 'Mainnet' : 'Testnet'} Horizon estimate`,
      icon: Activity,
    },
    {
      label: 'Active Nodes',
      value: overview ? overview.stats.activeNodes.toLocaleString() : '14,820',
      sub: '99.6% consensus quorum',
      icon: Cpu,
    },
  ]

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
      >
        <div className="space-y-2.5 max-w-2xl">
          <p className="text-xs font-medium text-[#22d3ee]">
            {network === 'mainnet' ? 'Mainnet Horizon Connected' : 'Testnet Horizon Connected'} ·{' '}
            {overview?.source === 'horizon-live' ? 'Live Blockchain Stream' : 'Resilient Sync'}
          </p>
          <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white [text-wrap:balance]">
            {t.heroTitle}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
            {t.heroSubtitle}
          </p>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {quickActions.map(({ label, icon: Icon, action }) => (
            <button
              key={label}
              type="button"
              onClick={action}
              className="h-10 px-4 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-[#0f0f19] dark:hover:bg-[#212131] text-slate-900 dark:text-white border border-slate-200 dark:border-white/10 flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Icon className="h-3.5 w-3.5 text-[#a855f7]" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </motion.section>

      {/* 4 Stat Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {stats.map(({ label, value, sub, icon: Icon }) => (
          <div
            key={label}
            className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-5 flex items-start justify-between gap-4"
          >
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
              <p className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {value}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">{sub}</p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-[#a855f7]/10 border border-[#a855f7]/25 flex items-center justify-center shrink-0">
              <Icon className="h-5 w-5 text-[#22d3ee]" />
            </div>
          </div>
        ))}
      </section>

      {/* Main Split: Live Feed + Sidebar Lists */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Live Transaction Feed */}
        <section className="xl:col-span-2 rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Live Transaction Feed
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Auto-refreshes every 10 seconds · Human-language translation active
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={refreshOverview}
                className="h-8 px-3 rounded-lg text-xs font-medium bg-slate-100 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 flex items-center gap-1.5 hover:border-[#22d3ee]/40 whitespace-nowrap cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${overviewLoading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveModule('explorer')}
                className="h-8 px-3 rounded-lg text-xs font-medium text-[#a855f7] dark:text-[#22d3ee] hover:underline flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <span>Open Explorer</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-white/5">
            {overviewLoading && !overview ? (
              Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="px-5 py-4 flex items-center justify-between gap-4 animate-pulse">
                  <div className="space-y-2 flex-1">
                    <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-white/10" />
                    <div className="h-3 w-1/2 rounded bg-slate-200 dark:bg-white/10" />
                  </div>
                  <div className="h-4 w-20 rounded bg-slate-200 dark:bg-white/10" />
                </div>
              ))
            ) : (
              (overview?.transactions || []).slice(0, 10).map((tx) => (
                <button
                  key={tx.id}
                  type="button"
                  onClick={() => openTxInExplorer(tx.hash)}
                  className="w-full text-left px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="space-y-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {tx.humanSentence}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono">
                      <span>{tx.senderLabel}</span>
                      <span aria-hidden="true">-&gt;</span>
                      <span>{tx.receiverLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>Ledger #{tx.ledger.toLocaleString()}</span>
                      <span aria-hidden="true">·</span>
                      <span className={tx.successful ? 'text-emerald-500' : 'text-red-400'}>
                        {tx.successful ? 'Success' : 'Failed'}
                      </span>
                    </div>
                  </div>
                  <div className="text-left sm:text-right shrink-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white font-mono tabular-nums">
                      {tx.amount} {tx.assetCode}
                    </p>
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      {new Date(tx.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>
        </section>

        {/* Right Column: Trending Wallets & Top Validators */}
        <div className="space-y-6">
          <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Trending Wallets
              </h2>
              <button
                type="button"
                onClick={() => setActiveModule('explorer')}
                className="text-xs text-[#a855f7] dark:text-[#22d3ee] hover:underline cursor-pointer"
              >
                Inspect
              </button>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-white/5">
              {TRENDING_WALLETS.map((w) => (
                <button
                  key={w.address}
                  type="button"
                  onClick={() => openAccountInExplorer(w.address)}
                  className="w-full py-3 first:pt-0 last:pb-0 text-left flex items-center justify-between gap-3 hover:opacity-85 cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {w.handle}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {w.role} · Trust {w.trustScore}/100
                    </p>
                  </div>
                  <span className="text-xs font-mono font-medium text-[#22d3ee] tabular-nums shrink-0">
                    {w.volume24h}
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Top Validators
              </h2>
              <button
                type="button"
                onClick={() => setActiveModule('node')}
                className="text-xs text-[#a855f7] dark:text-[#22d3ee] hover:underline cursor-pointer"
              >
                Leaderboard
              </button>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-white/5">
              {TOP_VALIDATORS.map((v, i) => (
                <div
                  key={v.name}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                      {i + 1}. {v.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {v.city} · Uptime {v.uptime}
                    </p>
                  </div>
                  <span className="text-xs font-mono font-semibold text-emerald-500 tabular-nums shrink-0">
                    {v.score}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
