import React, { useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  BadgeCheck,
  Globe2,
  Hash,
  HelpCircle,
  MessagesSquare,
  Send,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { useOmni } from '../context/OmniContext'
import { safeFetchJson } from '../lib/safeFetch'
import type {
  GlobalChatCategory,
  GlobalChatMessage,
  GlobalChatRoomId,
  GlobalChatState,
} from '../types/omni'

type ChatFilter = 'All' | GlobalChatCategory

export const GlobalChat: React.FC = () => {
  const { globalChatState, setGlobalChatState, session, notify } = useOmni()
  const [activeRoomId, setActiveRoomId] = useState<GlobalChatRoomId>('global-trading')
  const [filter, setFilter] = useState<ChatFilter>('All')
  const [postCategory, setPostCategory] = useState<GlobalChatCategory>('Trading')
  const [inputText, setInputText] = useState('')
  const [sending, setSending] = useState(false)
  const bottomRef = useRef<HTMLDivElement | null>(null)

  const rooms = globalChatState?.rooms || [
    { id: 'global-trading' as const, name: '#Global-Trading', onlineCount: 12482 },
    { id: 'indonesia' as const, name: '#Indonesia', onlineCount: 3241 },
    { id: 'philippines' as const, name: '#Philippines', onlineCount: 2108 },
    { id: 'nigeria' as const, name: '#Nigeria', onlineCount: 1876 },
  ]

  const activeRoom = rooms.find((r) => r.id === activeRoomId) || rooms[0]

  const visibleMessages = useMemo(() => {
    const all = globalChatState?.messages || []
    return all.filter((m) => {
      if (m.roomId !== activeRoomId) return false
      if (filter === 'All') return true
      return m.category === filter
    })
  }, [globalChatState, activeRoomId, filter])

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = inputText.trim()
    if (!trimmed || sending) return
    setSending(true)
    try {
      const res = await safeFetchJson<{
        message: GlobalChatMessage
        state: GlobalChatState
        error?: string
      }>('/api/chat/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomId: activeRoomId,
          category: postCategory,
          text: trimmed,
        }),
      })
      if (!res.ok || !res.data) {
        notify(res.error || 'Could not send chat message.', 'error')
        return
      }
      setGlobalChatState(res.data.state)
      setInputText('')
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 60)
    } finally {
      setSending(false)
    }
  }

  const getCategoryStyle = (category: GlobalChatCategory) => {
    if (category === 'Scam Alert') {
      return 'bg-red-500/15 text-red-400 border-red-500/35'
    }
    if (category === 'Help') {
      return 'bg-amber-500/15 text-amber-400 border-amber-500/35'
    }
    return 'bg-[#22d3ee]/15 text-[#22d3ee] border-[#22d3ee]/35'
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#22d3ee]">
            Real-Time Pioneer Community Channels · Signed in as {session.username}
          </p>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            OMNI Global Chat
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Coordinate escrow trades, get regional merchant support, and share verified scam alerts across 4 live channels.
          </p>
        </div>

        <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-xs shrink-0">
          <Users className="h-4 w-4 text-[#22d3ee]" />
          <span className="font-semibold text-slate-900 dark:text-white tabular-nums">
            {rooms.reduce((sum, r) => sum + r.onlineCount, 0).toLocaleString()} Pioneers Online
          </span>
        </div>
      </section>

      {/* Rooms Sidebar + Chat Box */}
      <section className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* 4 Rooms List */}
        <aside className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-4 space-y-2">
          <p className="px-2 pb-1 text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <Globe2 className="h-3.5 w-3.5 text-[#a855f7]" />
            <span>Community Rooms</span>
          </p>

          {rooms.map((room) => {
            const active = room.id === activeRoomId
            return (
              <button
                key={room.id}
                type="button"
                onClick={() => setActiveRoomId(room.id)}
                className={`w-full p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#a855f7]/20 to-[#22d3ee]/15 border-[#22d3ee]/50'
                    : 'bg-slate-50 dark:bg-[#0f0f19] border-slate-200 dark:border-white/10 hover:border-[#a855f7]/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1">
                    <Hash className="h-3.5 w-3.5 text-[#22d3ee]" />
                    {room.name.replace('#', '')}
                  </span>
                </div>
                <p className="mt-1 text-xs text-emerald-500 font-medium tabular-nums">
                  {room.onlineCount.toLocaleString()} online
                </p>
              </button>
            )
          })}
        </aside>

        {/* Active Chat Thread */}
        <div className="lg:col-span-3 rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 overflow-hidden flex flex-col min-h-[560px]">
          {/* Room Header + Category Filters */}
          <div className="px-5 py-4 border-b border-slate-200 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <MessagesSquare className="h-4 w-4 text-[#22d3ee]" />
              <span className="font-display text-base font-bold text-slate-900 dark:text-white">
                {activeRoom.name}
              </span>
              <span className="text-xs text-slate-500 tabular-nums">
                · {activeRoom.onlineCount.toLocaleString()} online
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(['All', 'Trading', 'Help', 'Scam Alert'] as ChatFilter[]).map((tab) => {
                const active = filter === tab
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setFilter(tab)}
                    className={`h-8 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'omni-gradient-bg text-white'
                        : 'bg-slate-100 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {tab}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Messages Stream */}
          <div className="flex-1 p-5 space-y-3.5 overflow-y-auto max-h-[420px]">
            {visibleMessages.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-500">
                No {filter} messages in {activeRoom.name} yet. Send one below!
              </div>
            ) : (
              visibleMessages.map((msg) => {
                const isMine = msg.sender === session.username
                return (
                  <div
                    key={msg.id}
                    className={`p-4 rounded-xl border space-y-1.5 ${
                      isMine
                        ? 'bg-[#a855f7]/10 border-[#a855f7]/35'
                        : 'bg-slate-50 dark:bg-[#0f0f19] border-slate-200 dark:border-white/10'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          {msg.sender}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-400">
                          {msg.badge === 'Verified' || msg.badge === 'Validator' ? (
                            <BadgeCheck className="h-3.5 w-3.5" />
                          ) : (
                            <ShieldCheck className="h-3.5 w-3.5" />
                          )}
                          {msg.badge}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${getCategoryStyle(
                            msg.category
                          )}`}
                        >
                          {msg.category}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-500 tabular-nums">
                        {new Date(msg.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>

                    <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                      {msg.text}
                    </p>
                  </div>
                )
              })
            )}
            <div ref={bottomRef} />
          </div>

          {/* Message Input Bar */}
          <form
            onSubmit={handleSendMessage}
            className="p-4 border-t border-slate-200 dark:border-white/10 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
          >
            <select
              value={postCategory}
              onChange={(e) => setPostCategory(e.target.value as GlobalChatCategory)}
              aria-label="Message category"
              className="h-10 px-3 rounded-xl text-xs font-semibold bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#a855f7]"
            >
              <option value="Trading">Trading</option>
              <option value="Help">Help</option>
              <option value="Scam Alert">Scam Alert</option>
            </select>

            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={`Message ${activeRoom.name} as ${session.username}...`}
              className="flex-1 h-10 px-4 rounded-xl text-sm bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-[#a855f7]"
            />

            <button
              type="submit"
              disabled={sending || !inputText.trim()}
              className="h-10 px-5 rounded-xl text-xs font-semibold text-white omni-gradient-bg disabled:opacity-50 flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {postCategory === 'Scam Alert' ? (
                <AlertTriangle className="h-3.5 w-3.5" />
              ) : postCategory === 'Help' ? (
                <HelpCircle className="h-3.5 w-3.5" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              <span>{sending ? 'Sending...' : 'Send'}</span>
            </button>
          </form>
        </div>
      </section>
    </div>
  )
}
