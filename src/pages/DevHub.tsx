import React, { useState } from 'react'
import { Check, Code2, Copy, Play, Terminal } from 'lucide-react'
import { useOmni } from '../context/OmniContext'

const ENDPOINTS = [
  {
    id: 'health',
    method: 'GET',
    path: '/api/health',
    desc: 'Service liveness check and server timestamp.',
  },
  {
    id: 'overview',
    method: 'GET',
    path: '/api/horizon/overview?network=testnet',
    desc: 'Live Horizon overview: latest ledger, transactions, operations, and hourly metrics.',
  },
  {
    id: 'nodes',
    method: 'GET',
    path: '/api/nodes',
    desc: 'Validator leaderboard (Top 20) and local node resource telemetry.',
  },
  {
    id: 'bank',
    method: 'GET',
    path: '/api/bank/state',
    desc: 'Current Omni Bank balances, invoices, and lockup yield positions.',
  },
  {
    id: 'market',
    method: 'GET',
    path: '/api/market/state',
    desc: 'Custom marketplace listings and active 4-step escrow orders.',
  },
]

const INTEGRATION_SNIPPET = `// OMNI HUB Payment & Escrow SDK Example (TypeScript)
export async function createOmniCheckoutInvoice(amount: number, description: string) {
  const response = await fetch('https://your-omnihub-host/api/bank/invoice', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount, description }),
  });

  if (!response.ok) {
    throw new Error('Failed to generate OMNI HUB payment invoice');
  }

  const { invoice } = await response.json();
  return invoice.paymentLink;
}`

export const DevHub: React.FC = () => {
  const { notify } = useOmni()
  const [selectedEndpoint, setSelectedEndpoint] = useState(ENDPOINTS[1].path)
  const [responseOutput, setResponseOutput] = useState<string>('')
  const [responseMeta, setResponseMeta] = useState<{ status: number; ms: number } | null>(null)
  const [testing, setTesting] = useState(false)
  const [copied, setCopied] = useState(false)

  const handleTestEndpoint = async () => {
    setTesting(true)
    const started = performance.now()
    try {
      const res = await fetch(selectedEndpoint)
      const ms = Math.round(performance.now() - started)
      const json = await res.json()
      setResponseMeta({ status: res.status, ms })
      setResponseOutput(JSON.stringify(json, null, 2))
    } catch (err: any) {
      setResponseMeta({ status: 500, ms: Math.round(performance.now() - started) })
      setResponseOutput(JSON.stringify({ error: err?.message || 'Request failed' }, null, 2))
    } finally {
      setTesting(false)
    }
  }

  const copySnippet = () => {
    navigator.clipboard?.writeText(INTEGRATION_SNIPPET)
    setCopied(true)
    notify('Copied payment integration snippet.')
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-2">
        <p className="text-xs font-medium text-[#22d3ee]">Builder & Ecosystem APIs</p>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          OMNI Developer Hub
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          REST endpoints, live Horizon WebSocket streaming, and merchant invoice integration examples.
        </p>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Live Endpoint Tester */}
        <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Terminal className="h-4 w-4 text-[#a855f7]" />
              <span>Interactive API Tester</span>
            </h2>
            {responseMeta && (
              <span className="text-xs font-mono text-emerald-500 tabular-nums">
                HTTP {responseMeta.status} · {responseMeta.ms}ms
              </span>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <select
              value={selectedEndpoint}
              onChange={(e) => setSelectedEndpoint(e.target.value)}
              className="flex-1 h-10 px-3 rounded-xl text-xs font-mono bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-[#a855f7]"
            >
              {ENDPOINTS.map((ep) => (
                <option key={ep.id} value={ep.path}>
                  {ep.method} {ep.path}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleTestEndpoint}
              disabled={testing}
              className="h-10 px-4 rounded-xl text-xs font-semibold text-white omni-gradient-bg flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="h-3.5 w-3.5" />
              <span>{testing ? 'Running...' : 'Try Endpoint'}</span>
            </button>
          </div>

          <div className="space-y-2">
            {ENDPOINTS.map((ep) => (
              <button
                key={ep.id}
                type="button"
                onClick={() => setSelectedEndpoint(ep.path)}
                className={`w-full text-left p-3 rounded-xl border text-xs transition-colors cursor-pointer ${
                  selectedEndpoint === ep.path
                    ? 'bg-[#a855f7]/10 border-[#a855f7]/40 text-slate-900 dark:text-white'
                    : 'bg-slate-50 dark:bg-[#0f0f19] border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400'
                }`}
              >
                <p className="font-mono font-semibold text-[#22d3ee]">
                  {ep.method} {ep.path}
                </p>
                <p className="mt-1 opacity-90">{ep.desc}</p>
              </button>
            ))}
          </div>

          {responseOutput && (
            <pre className="p-4 rounded-xl bg-slate-950 text-slate-100 border border-white/10 text-xs font-mono overflow-x-auto max-h-72">
              {responseOutput}
            </pre>
          )}
        </section>

        {/* Code Snippet & WebSocket Docs */}
        <div className="space-y-6">
          <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <Code2 className="h-4 w-4 text-[#22d3ee]" />
                <span>Payment Integration Snippet</span>
              </h2>
              <button
                type="button"
                onClick={copySnippet}
                className="h-8 px-3 rounded-lg text-xs font-medium bg-slate-100 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 flex items-center gap-1.5 cursor-pointer"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            <pre className="p-4 rounded-xl bg-slate-950 text-slate-100 border border-white/10 text-xs font-mono overflow-x-auto leading-relaxed">
              {INTEGRATION_SNIPPET}
            </pre>
          </section>

          <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-3">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              WebSocket Live Stream
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Connect to <code className="font-mono text-[#22d3ee]">wss://your-host/ws</code> to receive 10-second live ledger & transaction ticks broadcast directly from the Express WebSocket hub.
            </p>
            <pre className="p-3.5 rounded-xl bg-slate-950 text-slate-200 border border-white/10 text-xs font-mono overflow-x-auto">
{`const ws = new WebSocket(\`\${protocol}//\${location.host}/ws\`);
ws.onmessage = (event) => {
  const { type, transactions, latestLedger } = JSON.parse(event.data);
  if (type === 'horizon_tick') console.log(latestLedger, transactions);
};`}
            </pre>
          </section>
        </div>
      </div>
    </div>
  )
}
