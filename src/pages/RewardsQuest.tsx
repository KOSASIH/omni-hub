import React, { useState } from 'react'
import {
  Award,
  CheckCircle2,
  Coins,
  Flame,
  Gift,
  Sparkles,
  Trophy,
  UserPlus,
  Vault,
} from 'lucide-react'
import { useOmni } from '../context/OmniContext'
import { safeFetchJson } from '../lib/safeFetch'
import type { BankState, RewardsState } from '../types/omni'

export const RewardsQuest: React.FC = () => {
  const {
    rewardsState,
    setRewardsState,
    bankState,
    setBankState,
    setActiveModule,
    session,
    notify,
  } = useOmni()

  const [claimingKey, setClaimingKey] = useState<string | null>(null)
  const [inviting, setInviting] = useState(false)

  const streakDays = rewardsState?.streakDays ?? 7
  const streakRewardPi = rewardsState?.streakRewardPi ?? 0.5
  const streakClaimed = rewardsState?.streakClaimedToday ?? false
  const quests = rewardsState?.quests || []
  const leaderboard = rewardsState?.leaderboard || []

  const handleClaim = async (payload: { type: 'streak' | 'quest'; questId?: string }) => {
    const key = payload.type === 'streak' ? 'streak' : payload.questId || 'quest'
    setClaimingKey(key)
    try {
      const res = await safeFetchJson<{
        creditedPi: number
        rewardsState: RewardsState
        bankState: BankState
        error?: string
      }>('/api/rewards/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!res.ok || !res.data) {
        notify(res.error || 'Unable to claim reward.', 'error')
        return
      }

      setRewardsState(res.data.rewardsState)
      setBankState(res.data.bankState)
      notify(
        `Claimed +${res.data.creditedPi.toFixed(2)} Pi! Credited straight to your OMNI Bank balance.`
      )
    } finally {
      setClaimingKey(null)
    }
  }

  const handleSendInvite = async () => {
    setInviting(true)
    try {
      const res = await safeFetchJson<RewardsState>('/api/rewards/invite', {
        method: 'POST',
      })
      if (res.ok && res.data) {
        setRewardsState(res.data)
        const inviteQ = res.data.quests.find((q) => q.id === 'QST-2')
        notify(
          inviteQ?.status === 'Done'
            ? '3/3 Friends invited! You can now claim your 3.50 Pi quest reward.'
            : `Referral invite accepted (${inviteQ?.progress}/${inviteQ?.target}).`,
          'info'
        )
      }
    } finally {
      setInviting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#22d3ee]">
            Pioneer Loyalty &amp; Milestones · {session.username}
          </p>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            OMNI Rewards &amp; Quest
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Complete ecosystem quests, preserve daily streaks, and claim Pi rewards straight into OMNI Bank.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-xs whitespace-nowrap shrink-0">
            <span className="text-slate-500 dark:text-slate-400">OMNI Bank Balance: </span>
            <span className="font-bold text-slate-900 dark:text-white tabular-nums">
              {(bankState?.availableBalance ?? 0).toFixed(2)} Pi
            </span>
          </div>
          <div className="px-4 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs whitespace-nowrap shrink-0">
            <span className="text-emerald-600 dark:text-emerald-300">Total Claimed: </span>
            <span className="font-bold text-emerald-500 tabular-nums">
              {(rewardsState?.totalClaimedPi ?? 12.5).toFixed(2)} Pi
            </span>
          </div>
        </div>
      </section>

      {/* Daily Login Streak Banner */}
      <section className="rounded-2xl bg-gradient-to-r from-[#a855f7]/20 via-[#16161f] to-[#22d3ee]/15 border border-[#a855f7]/35 p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#22d3ee]">
            <Flame className="h-4 w-4 text-amber-400" />
            <span>Daily Login Streak Active</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-white tabular-nums">
            Daily Login Streak: {streakDays} Days · Reward: {streakRewardPi.toFixed(1)} Pi
          </h2>
          <p className="text-xs text-slate-300">
            Keep your streak alive by checking into OMNI HUB daily. Rewards credit instantly to OMNI Bank.
          </p>

          <div className="flex items-center gap-2 pt-2">
            {[1, 2, 3, 4, 5, 6, 7].map((day) => (
              <div
                key={day}
                className="h-8 w-8 rounded-lg omni-gradient-bg text-white text-xs font-bold flex items-center justify-center tabular-nums"
              >
                D{day}
              </div>
            ))}
          </div>
        </div>

        <button
          type="button"
          disabled={streakClaimed || claimingKey === 'streak'}
          onClick={() => handleClaim({ type: 'streak' })}
          className={`h-11 px-6 rounded-xl text-sm font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 ${
            streakClaimed
              ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 cursor-default'
              : 'omni-gradient-bg text-white cursor-pointer hover:opacity-95 shadow-lg shadow-[#a855f7]/25'
          }`}
        >
          {streakClaimed ? (
            <>
              <CheckCircle2 className="h-4 w-4" />
              <span>Claimed Today</span>
            </>
          ) : (
            <>
              <Gift className="h-4 w-4" />
              <span>
                {claimingKey === 'streak'
                  ? 'Claiming...'
                  : `Claim Reward (+${streakRewardPi.toFixed(1)} Pi)`}
              </span>
            </>
          )}
        </button>
      </section>

      {/* Quests Grid + Top 5 Leaderboard */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        {/* Quests */}
        <div className="xl:col-span-2 rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Ecosystem Quests
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Complete milestones across Escrow, Referrals, Merchant Rating, and Staking Vault.
              </p>
            </div>
            <Sparkles className="h-5 w-5 text-[#22d3ee]" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {quests.map((quest) => {
              const pct = Math.min(100, Math.round((quest.progress / quest.target) * 100))
              const isDone = quest.status === 'Done'
              const isClaimed = quest.status === 'Claimed'

              return (
                <div
                  key={quest.id}
                  className="rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span
                        className={`font-semibold ${
                          isClaimed
                            ? 'text-slate-500'
                            : isDone
                              ? 'text-emerald-500'
                              : 'text-[#22d3ee]'
                        }`}
                      >
                        {isClaimed ? 'CLAIMED' : isDone ? 'DONE' : `IN PROGRESS (${quest.progress}/${quest.target})`}
                      </span>
                      <span className="font-bold text-[#a855f7] tabular-nums">
                        +{quest.rewardPi.toFixed(1)} Pi
                      </span>
                    </div>

                    <div>
                      <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                        {quest.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        {quest.description}
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                        <span>Progress</span>
                        <span>
                          {quest.progress}/{quest.target} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full omni-gradient-bg transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-1">
                    {isDone ? (
                      <button
                        type="button"
                        disabled={claimingKey === quest.id}
                        onClick={() => handleClaim({ type: 'quest', questId: quest.id })}
                        className="h-9 w-full rounded-xl text-xs font-semibold text-white omni-gradient-bg flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Coins className="h-3.5 w-3.5" />
                        <span>
                          {claimingKey === quest.id
                            ? 'Crediting Bank...'
                            : `Claim Reward (${quest.rewardPi} Pi)`}
                        </span>
                      </button>
                    ) : isClaimed ? (
                      <div className="h-9 w-full rounded-xl text-xs font-semibold bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 flex items-center justify-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Added to OMNI Bank</span>
                      </div>
                    ) : quest.id === 'QST-2' ? (
                      <button
                        type="button"
                        disabled={inviting}
                        onClick={handleSendInvite}
                        className="h-9 w-full rounded-xl text-xs font-semibold bg-white dark:bg-[#16161f] border border-[#22d3ee]/40 text-[#22d3ee] hover:bg-[#22d3ee]/10 flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        <span>{inviting ? 'Sending...' : 'Invite Friend (+1 Progress)'}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setActiveModule('staking')}
                        className="h-9 w-full rounded-xl text-xs font-semibold bg-white dark:bg-[#16161f] border border-[#a855f7]/40 text-[#a855f7] hover:bg-[#a855f7]/10 flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Vault className="h-3.5 w-3.5" />
                        <span>Open Staking Vault</span>
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Top 5 Pioneers Leaderboard */}
        <aside className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Top 5 Pioneers
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ranked by claimed quest rewards
              </p>
            </div>
            <Trophy className="h-5 w-5 text-amber-400" />
          </div>

          <div className="space-y-2.5">
            {leaderboard.map((entry) => {
              const isMe = entry.handle === session.username
              return (
                <div
                  key={entry.handle}
                  className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${
                    isMe
                      ? 'bg-[#a855f7]/10 border-[#22d3ee]/50'
                      : 'bg-slate-50 dark:bg-[#0f0f19] border-slate-200 dark:border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`h-8 w-8 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 tabular-nums ${
                        entry.rank === 1
                          ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                          : 'bg-white dark:bg-[#16161f] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-white/10'
                      }`}
                    >
                      #{entry.rank}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {entry.handle} {isMe ? '(You)' : ''}
                      </p>
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        {entry.city} · {entry.questsCompleted} quests
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-500 tabular-nums">
                      <Award className="h-3.5 w-3.5" />
                      {entry.totalRewardsPi.toFixed(1)} Pi
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </aside>
      </section>
    </div>
  )
}
