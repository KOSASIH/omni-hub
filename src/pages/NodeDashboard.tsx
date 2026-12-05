import React, { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Globe,
  HardDrive,
  Power,
  RefreshCw,
  Server,
} from 'lucide-react'
import { safeFetchJson } from '../lib/safeFetch'
import type { NodeValidator } from '../types/omni'

interface MyNodeData {
  name: string
  status: 'Online' | 'Offline'
  uptime: number
  validatedToday: number
  globalRank: number
  indonesiaRank: number
  cpuPct: number
  ramPct: number
  diskPct: number
  syncProgress: number
  latestLedger: number
  alerts: Array<{
    id: string
    severity: 'warning' | 'info'
    message: string
    time: string
  }>
}

export const NodeDashboard: React.FC = () => {
  const [validators, setValidators] = useState<NodeValidator[]>([])
  const [myNode, setMyNode] = useState<MyNodeData | null>(null)
  const [loading, setLoading] = useState(true)
  const [regionFilter, setRegionFilter] = useState<'All' | 'Indonesia' | 'Global'>('All')
  const [selectedNode, setSelectedNode] = useState<NodeValidator | null>(null)
  const [nodeOverrideOnline, setNodeOverrideOnline] = useState(true)

  const fetchNodes = async () => {
    setLoading(true)
    try {
      const res = await safeFetchJson<{ validators?: NodeValidator[]; myNode?: MyNodeData }>(
        '/api/nodes'
      )
      if (res.ok && res.data) {
        setValidators(res.data.validators || [])
        setMyNode(res.data.myNode || null)
        if (!selectedNode && res.data.validators?.length) {
          setSelectedNode(res.data.validators[0])
        }
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchNodes()
  }, [])

  const filteredValidators = useMemo(() => {
    if (regionFilter === 'All') return validators
    return validators.filter((v) => v.region === regionFilter)
  }, [validators, regionFilter])

  const gauges = [
    { label: 'CPU Load', pct: nodeOverrideOnline ? myNode?.cpuPct ?? 38 : 0, tone: '#a855f7' },
    { label: 'Memory (RAM)', pct: nodeOverrideOnline ? myNode?.ramPct ?? 62 : 12, tone: '#22d3ee' },
    { label: 'NVMe Storage', pct: myNode?.diskPct ?? 54, tone: '#10b981' },
    { label: 'Quorum Sync', pct: nodeOverrideOnline ? myNode?.syncProgress ?? 100 : 0, tone: '#22d3ee' },
  ]

  return (
    <div className="space-y-6">
      {/* Header & Node Power Controls */}
      <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#22d3ee]">Validator Telemetry & Consensus Mesh</p>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            OMNI Node Dashboard
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Monitor personal validator uptime, peer quorum synchronization, and global Top 20 nodes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setNodeOverrideOnline((v) => !v)}
            className={`h-10 px-4 rounded-xl text-xs font-semibold border flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              nodeOverrideOnline
                ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-500'
                : 'bg-red-500/15 border-red-500/35 text-red-400'
            }`}
          >
            <Power className="h-3.5 w-3.5" />
            <span>My Node: {nodeOverrideOnline ? 'Online' : 'Offline'}</span>
          </button>

          <button
            type="button"
            onClick={fetchNodes}
            className="h-10 px-4 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-200 flex items-center gap-2 hover:border-[#22d3ee]/40 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Telemetry</span>
          </button>
        </div>
      </section>

      {/* Top 4 Metrics for My Node */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-5 space-y-1.5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Node Status</p>
          <p
            className={`font-display text-2xl font-bold ${
              nodeOverrideOnline ? 'text-emerald-500' : 'text-red-400'
            }`}
          >
            {nodeOverrideOnline ? 'Online' : 'Offline'}
          </p>
          <p className="text-xs font-mono text-slate-500 truncate">
            {myNode?.name || 'Kosasih-Home-Node-01'}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-5 space-y-1.5">
          <p className="text-xs text-slate-500 dark:text-slate-400">30-Day Uptime</p>
          <p className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {myNode ? `${myNode.uptime}%` : '99.64%'}
          </p>
          <p className="text-xs text-slate-500 tabular-nums">
            Ledger #{(myNode?.latestLedger ?? 54218912).toLocaleString()}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-5 space-y-1.5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Validated Tx Today</p>
          <p className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {nodeOverrideOnline ? (myNode?.validatedToday ?? 14920).toLocaleString() : '0'}
          </p>
          <p className="text-xs text-[#22d3ee]">Stellar Consensus Quorum</p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-5 space-y-1.5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Validator Ranking</p>
          <p className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            #{myNode?.globalRank ?? 184} Global
          </p>
          <p className="text-xs text-slate-500 tabular-nums">
            #{myNode?.indonesiaRank ?? 12} Indonesia Regional
          </p>
        </div>
      </section>

      {/* Gauges + Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Cpu className="h-4 w-4 text-[#a855f7]" />
              <span>My Node Resource Gauges</span>
            </h2>
            <span className="text-xs font-mono text-slate-500">v20.4.1 Horizon Core</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {gauges.map((g) => {
              const radius = 36
              const circumference = 2 * Math.PI * radius
              const strokeDashoffset = circumference - (g.pct / 100) * circumference
              return (
                <div
                  key={g.label}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 flex flex-col items-center gap-2"
                >
                  <div className="relative h-24 w-24 flex items-center justify-center">
                    <svg className="h-24 w-24 -rotate-90" viewBox="0 0 88 88">
                      <circle
                        cx="44"
                        cy="44"
                        r={radius}
                        fill="transparent"
                        stroke="currentColor"
                        strokeWidth="7"
                        className="text-slate-200 dark:text-white/10"
                      />
                      <circle
                        cx="44"
                        cy="44"
                        r={radius}
                        fill="transparent"
                        stroke={g.tone}
                        strokeWidth="7"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={strokeDashoffset}
                        className="transition-all duration-700"
                      />
                    </svg>
                    <span className="absolute font-display text-base font-bold text-slate-900 dark:text-white tabular-nums">
                      {g.pct}%
                    </span>
                  </div>
                  <p className="text-xs font-medium text-slate-600 dark:text-slate-300 text-center">
                    {g.label}
                  </p>
                </div>
              )
            })}
          </div>
        </section>

        <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <HardDrive className="h-4 w-4 text-[#22d3ee]" />
            <span>Node Alerts</span>
          </h2>
          <div className="space-y-3">
            {(myNode?.alerts || []).map((alert) => (
              <div
                key={alert.id}
                className={`p-3.5 rounded-xl border text-xs space-y-1 ${
                  alert.severity === 'warning'
                    ? 'bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-200'
                    : 'bg-slate-50 dark:bg-[#0f0f19] border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2 font-semibold">
                  <span className="flex items-center gap-1.5">
                    {alert.severity === 'warning' ? (
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                    )}
                    <span>{alert.severity === 'warning' ? 'Downtime Notice' : 'Quorum Sync'}</span>
                  </span>
                  <span className="opacity-75">{alert.time}</span>
                </div>
                <p className="leading-relaxed opacity-90">{alert.message}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Visual Global Node Map */}
      <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Globe className="h-4 w-4 text-[#22d3ee]" />
              <span>Global Validator Topology</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Click any validator beacon to inspect latency, uptime, and daily validated throughput.
            </p>
          </div>
          {selectedNode && (
            <div className="text-xs font-mono text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-[#0f0f19] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10">
              {selectedNode.name} · {selectedNode.city} · {selectedNode.latencyMs}ms
            </div>
          )}
        </div>

        <div className="relative w-full aspect-[16/7] min-h-[240px] rounded-xl bg-slate-950 border border-white/10 overflow-hidden">
          {/* Subtle grid */}
          <svg
            viewBox="0 0 100 50"
            className="w-full h-full"
            preserveAspectRatio="xMidYMid meet"
            aria-label="Global validator node map"
          >
            <defs>
              <radialGradient id="nodeGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#a855f7" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Stylized Continents */}
            <g fill="#1e2235" stroke="#2d334d" strokeWidth="0.25">
              {/* North America */}
              <path d="M12,10 L29,9 L33,18 L24,26 L18,22 L12,15 Z" />
              {/* South America */}
              <path d="M26,28 L36,28 L39,37 L32,45 L27,39 Z" />
              {/* Europe */}
              <path d="M44,10 L56,9 L57,17 L46,18 Z" />
              {/* Africa */}
              <path d="M45,20 L58,20 L60,33 L52,41 L46,32 Z" />
              {/* Asia */}
              <path d="M58,9 L85,10 L89,22 L76,28 L61,24 Z" />
              {/* Indonesia Archipelago */}
              <path d="M72,29 L82,29 L83,32 L72,32 Z" />
              {/* Australia */}
              <path d="M78,35 L90,34 L91,42 L80,43 Z" />
            </g>

            {/* Validator Beacons */}
            {validators.map((node) => {
              const cx = node.coordinates.x
              const cy = Math.min(46, Math.max(4, node.coordinates.y * 0.5))
              const isSelected = selectedNode?.rank === node.rank
              const isId = node.region === 'Indonesia'
              return (
                <g
                  key={node.rank}
                  className="cursor-pointer"
                  onClick={() => setSelectedNode(node)}
                >
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isSelected ? 3.2 : 2.1}
                    fill="url(#nodeGlow)"
                    opacity={isSelected ? 0.9 : 0.45}
                  />
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isSelected ? 1.15 : 0.75}
                    fill={node.status === 'Online' ? (isId ? '#22d3ee' : '#a855f7') : '#f59e0b'}
                    stroke="#ffffff"
                    strokeWidth={isSelected ? 0.35 : 0.15}
                  />
                </g>
              )
            })}
          </svg>

          <div className="absolute bottom-3 left-3 flex items-center gap-4 text-[11px] text-slate-300 bg-black/60 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-white/10">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#22d3ee]" /> Indonesia Cluster
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#a855f7]" /> Global Peers
            </span>
          </div>
        </div>
      </section>

      {/* Top 20 Leaderboard */}
      <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Server className="h-4 w-4 text-[#a855f7]" />
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Top 20 Validator Leaderboard
            </h2>
          </div>

          <div className="flex items-center gap-1.5">
            {(['All', 'Indonesia', 'Global'] as const).map((region) => (
              <button
                key={region}
                type="button"
                onClick={() => setRegionFilter(region)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  regionFilter === region
                    ? 'omni-gradient-bg text-white'
                    : 'bg-slate-100 dark:bg-[#0f0f19] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {region}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-white/10 text-xs text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4 font-medium">Rank</th>
                <th className="py-3 px-4 font-medium">Validator Node</th>
                <th className="py-3 px-4 font-medium">Location</th>
                <th className="py-3 px-4 font-medium text-right">Uptime</th>
                <th className="py-3 px-4 font-medium text-right">Validated Today</th>
                <th className="py-3 px-4 font-medium text-right">Latency</th>
                <th className="py-3 px-4 font-medium text-right">Score</th>
                <th className="py-3 px-4 font-medium text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-white/5 text-sm">
              {filteredValidators.map((node) => (
                <tr
                  key={node.rank}
                  onClick={() => setSelectedNode(node)}
                  className="hover:bg-slate-50 dark:hover:bg-white/[0.03] cursor-pointer"
                >
                  <td className="py-3 px-4 font-mono text-xs text-slate-500 tabular-nums">
                    #{node.rank}
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-900 dark:text-white">
                    {node.name}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400">
                    {node.city}, {node.country}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums">
                    {node.uptime}%
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums">
                    {node.validatedToday.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs text-slate-500 tabular-nums">
                    {node.latencyMs}ms
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-[#22d3ee] tabular-nums">
                    {node.score}
                  </td>
                  <td className="py-3 px-4 text-right text-xs">
                    <span
                      className={`inline-flex items-center gap-1 font-medium ${
                        node.status === 'Online' ? 'text-emerald-500' : 'text-amber-500'
                      }`}
                    >
                      <Activity className="h-3 w-3" />
                      {node.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
