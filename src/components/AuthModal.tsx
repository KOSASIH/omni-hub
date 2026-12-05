import React, { useState } from 'react'
import { KeyRound, Mail, ShieldCheck, X } from 'lucide-react'
import { useOmni } from '../context/OmniContext'
import { safeFetchJson } from '../lib/safeFetch'
import type { UserSession } from '../types/omni'

const AuthModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { session, setSession, notify } = useOmni()
  const [tab, setTab] = useState<'pioneer-sdk' | 'email'>(session.method)
  const [username, setUsername] = useState(session.username.replace(/^@/, ''))
  const [email, setEmail] = useState(session.email)
  const [saving, setSaving] = useState(false)

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await safeFetchJson<UserSession>('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ method: tab, username, email, authenticated: true }),
      })
      if (!res.ok || !res.data) {
        notify(res.error || 'Unable to update session.', 'error')
        return
      }
      setSession(res.data)
      notify(`Signed in as ${res.data.username} (${tab === 'pioneer-sdk' ? 'Pioneer SDK' : 'Email'})`)
      onClose()
    } finally {
      setSaving(false)
    }
  }

  const handleSignOut = async () => {
    const res = await safeFetchJson<UserSession>('/api/auth/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ authenticated: false }),
    })
    if (!res.ok || !res.data) {
      notify(res.error || 'Unable to sign out right now.', 'error')
      return
    }
    setSession(res.data)
    notify('Signed out of active session.', 'info')
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/15 p-6 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            OMNI HUB Session
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0f0f19]">
          <button
            type="button"
            onClick={() => setTab('pioneer-sdk')}
            className={`py-2 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer ${
              tab === 'pioneer-sdk'
                ? 'bg-white dark:bg-[#232333] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5 text-[#22d3ee]" />
            <span>Pioneer SDK Sim</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('email')}
            className={`py-2 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer ${
              tab === 'email'
                ? 'bg-white dark:bg-[#232333] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Mail className="h-3.5 w-3.5 text-[#a855f7]" />
            <span>Email Auth</span>
          </button>
        </div>

        <form onSubmit={handleSignIn} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Handle / Username
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-[#a855f7]"
            />
          </div>

          {tab === 'email' && (
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-[#a855f7]"
              />
            </div>
          )}

          <div className="p-3 rounded-xl bg-slate-100 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-xs text-slate-600 dark:text-slate-400 flex items-start gap-2">
            <KeyRound className="h-4 w-4 text-[#22d3ee] shrink-0 mt-0.5" />
            <span>
              Simulated non-custodial session. OMNI HUB never asks for or stores wallet passphrases.
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            {session.authenticated ? (
              <button
                type="button"
                onClick={handleSignOut}
                className="px-4 py-2 rounded-xl text-xs font-medium border border-red-500/30 text-red-400 hover:bg-red-500/10 cursor-pointer"
              >
                Sign Out
              </button>
            ) : (
              <span />
            )}
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white omni-gradient-bg hover:opacity-95 cursor-pointer"
            >
              {saving ? 'Connecting...' : 'Authenticate Session'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default AuthModal
