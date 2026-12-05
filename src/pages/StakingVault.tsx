import React, { useMemo, useState } from 'react'
import {
  CheckCircle2,
  Clock,
  Coins,
  Lock,
  ShieldCheck,
  TrendingUp,
  Unlock,
  Vault,
} from 'lucide-react'
import { useOmni } from '../context/OmniContext'
import { safeFetchJson } from '../lib/safeFetch'
import type {
  BankState,
  RewardsState,
  StakingDurationMonths,
  StakingPosition,
  StakingState,
} from '../types/omni'

const VAULT_TIERS: Array<{
  months: StakingDurationMonths
  label: string
  apy: number
  audience: string
}> = [
  { months: 1, label: '1 Month', apy: 5.0, audience: 'Flexible short-term liquidity' },
  { months: 6, label: '6 Months', apy: 9.8, audience: 'Balanced yield growth' },
  { months: 12, label: '12 Months', apy: 14.2, audience: 'Maximum Pioneer vault yield' },
]

export const StakingVault: React.FC = () => {
  const {
    stakingState,
    setStakingState,
    bankState,
    setBankState,
    setRewardsState,
    session,
    notify,
  } = useOmni()

  const [selectedMonths, setSelectedMonths] = useState<StakingDurationMonths>(12)
  const [stakeAmount, setStakeAmount] = useState<number>(100)
  const [staking, setStaking] = useState(false)
  const [unstakingId, setUnstakingId] = useState<string | null>(null)

  const available = bankState?.availableBalance ?? 1428.5
  const maxSlider = Math.max(10, Math.floor(available))
  const safeSliderValue = Math.min(stakeAmount, maxSlider)

  const activeTier = useMemo(
    () => VAULT_TIERS.find((t) => t.months === selectedMonths) || VAULT_TIERS[2],
    [selectedMonths]
  )

  const projectedYield = useMemo(() => {
    return Number(
      ((safeSliderValue * (activeTier.apy / 100) * activeTier.months) / 12).toFixed(2)
    )
  }, [safeSliderValue, activeTier])

  const positions = stakingState?.positions || []
  const totalStaked = stakingState?.totalStaked ?? 650.0
  const totalRewards = stakingState?.totalRewardsEarned ?? 27.01

  const handleStakePi = async (e: React.FormEvent) => {
    e.preventDefault()
    if (safeSliderValue <= 0 || safeSliderValue > available) {
      notify('Enter a valid amount within your OMNI Bank balance.', 'error')
      return
    }
    setStaking(true)
    try {
      const res = await safeFetchJson<{
        position: StakingPosition
        stakingState: StakingState
        bankState: BankState
        rewardsState?: RewardsState
        error?: string
      }>('/api/staking/stake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: safeSliderValue,
          durationMonths: selectedMonths,
        }),
      })

      if (!res.ok || !res.data) {
        notify(res.error || 'Failed to stake Pi in vault.', 'error')
        return
      }

      setStakingState(res.data.stakingState)
      setBankState(res.data.bankState)
      if (res.data.rewardsState) setRewardsState(res.data.rewardsState)
      notify(
        `Staked ${safeSliderValue.toFixed(2)} Pi in ${activeTier.label} Vault (${activeTier.apy}% APY).`
      )
    } finally {
      setStaking(false)
    }
  }

  const handleUnstake = async (pos: StakingPosition) => {
    if (pos.locked) return
    setUnstakingId(pos.id)
    try {
      const res = await safeFetchJson<{
        unstaked: number
        stakingState: StakingState
        bankState: BankState
        error?: string
      }>(`/api/staking/${pos.id}/unstake`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      })

      if (!res.ok || !res.data) {
        notify(res.error || 'Could not unstake vault position.', 'error')
        return
      }

      setStakingState(res.data.stakingState)
      setBankState(res.data.bankState)
      notify(
        `Unstaked ${res.data.unstaked.toFixed(2)} Pi (${pos.amount.toFixed(2)} Pi + ${pos.rewardsEarned.toFixed(2)} Pi rewards) to OMNI Bank.`
      )
    } finally {
      setUnstakingId(null)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#22d3ee]">
            Non-Custodial Yield Vault · {session.username}
          </p>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            OMNI Staking Vault
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Lock Pi across 1, 6, or 12-month vaults to earn predictable APY rewards while reducing circulating supply.
          </p>
        </div>

        <div className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-xs whitespace-nowrap shrink-0">
          <span className="text-slate-500 dark:text-slate-400">Bank Available: </span>
          <span className="font-bold text-slate-900 dark:text-white tabular-nums">
            {available.toFixed(2)} Pi
          </span>
        </div>
      </section>

      {/* 4 Required KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Total Staked by {stakingState?.staker || session.username}</span>
            <Vault className="h-4 w-4 text-[#a855f7]" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {totalStaked.toFixed(2)} Pi
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Across {positions.length} active vault{positions.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Primary Vault APY</span>
            <TrendingUp className="h-4 w-4 text-[#22d3ee]" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-[#22d3ee] tabular-nums">
            {stakingState?.primaryApy ?? 14.2}%
          </p>
          <p className="mt-1 text-xs text-slate-500">Compounded yield tier</p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Primary Lockup</span>
            <Clock className="h-4 w-4 text-[#a855f7]" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {stakingState?.lockupMonths ?? 12} Months
          </p>
          <p className="mt-1 text-xs text-slate-500">365-day commitment term</p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Rewards Earned</span>
            <Coins className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-emerald-500 tabular-nums">
            +{totalRewards.toFixed(2)} Pi
          </p>
          <p className="mt-1 text-xs text-slate-500">Accrued across vaults</p>
        </div>
      </section>

      {/* Stake Creator + 3 Vault Tiers */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={handleStakePi}
          className="lg:col-span-2 rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-6"
        >
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Select Staking Vault Tier
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Choose lockup duration and slide to allocate Pi from your OMNI Bank available balance.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {VAULT_TIERS.map((tier) => {
              const active = selectedMonths === tier.months
              return (
                <button
                  key={tier.months}
                  type="button"
                  onClick={() => setSelectedMonths(tier.months)}
                  className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-gradient-to-br from-[#a855f7]/20 to-[#22d3ee]/15 border-[#22d3ee]/60'
                      : 'bg-slate-50 dark:bg-[#0f0f19] border-slate-200 dark:border-white/10 hover:border-[#a855f7]/40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">
                      {tier.label}
                    </span>
                    <span className="text-sm font-bold text-[#22d3ee] tabular-nums">
                      {tier.apy}% APY
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                    {tier.audience}
                  </p>
                </button>
              )
            })}
          </div>

          <div className="space-y-3 p-4 rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="stake-slider" className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Stake Amount (Slider)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={maxSlider}
                  value={safeSliderValue}
                  onChange={(e) => setStakeAmount(Math.max(1, Number(e.target.value) || 1))}
                  className="w-24 h-8 px-2.5 rounded-lg text-sm font-mono font-bold text-right bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white tabular-nums focus:outline-none focus:border-[#a855f7]"
                />
                <span className="text-xs font-semibold text-[#22d3ee]">Pi</span>
              </div>
            </div>

            <input
              id="stake-slider"
              type="range"
              min={1}
              max={maxSlider}
              step={1}
              value={safeSliderValue}
              onChange={(e) => setStakeAmount(Number(e.target.value))}
              className="w-full accent-[#a855f7] cursor-pointer"
            />

            <div className="flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
              <span>1 Pi</span>
              <div className="flex items-center gap-2">
                {[25, 50, 100, 250].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setStakeAmount(Math.min(maxSlider, preset))}
                    className="px-2 py-0.5 rounded bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 hover:border-[#22d3ee]/50 text-slate-600 dark:text-slate-300 cursor-pointer"
                  >
                    {preset} Pi
                  </button>
                ))}
              </div>
              <span>{maxSlider.toLocaleString()} Pi</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
            <div className="text-xs text-slate-600 dark:text-slate-300 space-y-0.5">
              <p>
                Estimated Maturity Reward:{' '}
                <span className="font-bold text-emerald-500 tabular-nums">
                  +{projectedYield.toFixed(2)} Pi
                </span>
              </p>
              <p className="text-slate-500 tabular-nums">
                Total Unlock Payout: {(safeSliderValue + projectedYield).toFixed(2)} Pi after{' '}
                {activeTier.label}
              </p>
            </div>

            <button
              type="submit"
              disabled={staking || available < 1}
              className="h-11 px-6 rounded-xl text-sm font-semibold text-white omni-gradient-bg disabled:opacity-50 flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
            >
              <Lock className="h-4 w-4" />
              <span>{staking ? 'Locking Vault...' : 'Stake Pi'}</span>
            </button>
          </div>
        </form>

        {/* Vault Security Summary */}
        <aside className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-[#22d3ee] text-xs font-semibold">
              <ShieldCheck className="h-4 w-4" />
              <span>Vault Protection Rules</span>
            </div>
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Deterministic Lockup Schedule
            </h3>
            <div className="space-y-3 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              <p>
                Locked vaults remain non-withdrawable until their maturity timestamp completes 100% progress.
              </p>
              <p>
                Once matured, clicking <strong className="text-slate-900 dark:text-white">Unstake</strong> returns your principal plus accrued APY yield directly into OMNI Bank.
              </p>
              <p>
                Staking at least 100 Pi also completes the <strong className="text-[#a855f7]">Stake 100 Pi</strong> Quest inside Rewards &amp; Quest.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Selected Tier</span>
              <span className="font-semibold text-slate-900 dark:text-white">
                {activeTier.label}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Yield Rate</span>
              <span className="font-semibold text-[#22d3ee] tabular-nums">
                {activeTier.apy}% APY
              </span>
            </div>
          </div>
        </aside>
      </section>

      {/* Active & Matured Vault Positions with Lockup Time Remaining Progress */}
      <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Your Staking Vault Positions
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Unstake is disabled while lockup time remains and unlocks automatically at 100% maturity.
          </p>
        </div>

        {positions.length === 0 ? (
          <div className="p-8 rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-center text-sm text-slate-500">
            No active staking vaults. Use the slider above to stake your first Pi vault.
          </div>
        ) : (
          <div className="space-y-3">
            {positions.map((pos) => {
              const remainingDays = Math.max(
                0,
                Math.ceil((new Date(pos.unlockAt).getTime() - Date.now()) / 86_400_000)
              )
              return (
                <div
                  key={pos.id}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono text-slate-700 dark:text-slate-300 font-semibold">
                        {pos.id}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{pos.durationMonths} Month Vault</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#22d3ee] font-semibold tabular-nums">
                        {pos.apy}% APY
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-emerald-500 font-semibold tabular-nums">
                        +{pos.rewardsEarned.toFixed(2)} Pi earned
                      </span>
                    </div>

                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="font-display text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                        {pos.amount.toFixed(2)} Pi
                      </p>
                      <span className="text-xs text-slate-500 tabular-nums">
                        {pos.locked
                          ? `${remainingDays} days remaining (${pos.progressPct}% elapsed)`
                          : 'Lockup Complete (100%)'}
                      </span>
                    </div>

                    <div className="h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full omni-gradient-bg transition-all"
                        style={{ width: `${Math.min(100, Math.max(4, pos.progressPct))}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                        pos.locked ? 'text-amber-500' : 'text-emerald-500'
                      }`}
                    >
                      {pos.locked ? (
                        <>
                          <Lock className="h-3.5 w-3.5" />
                          <span>Locked</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Unlocked</span>
                        </>
                      )}
                    </span>

                    <button
                      type="button"
                      disabled={pos.locked || unstakingId === pos.id}
                      onClick={() => handleUnstake(pos)}
                      className={`h-9 px-4 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                        pos.locked
                          ? 'bg-slate-200 dark:bg-white/5 text-slate-400 dark:text-slate-500 cursor-not-allowed border border-slate-300 dark:border-white/10'
                          : 'omni-gradient-bg text-white cursor-pointer hover:opacity-95'
                      }`}
                    >
                      <Unlock className="h-3.5 w-3.5" />
                      <span>
                        {unstakingId === pos.id
                          ? 'Unstaking...'
                          : pos.locked
                            ? 'Unstake (Locked)'
                            : 'Unstake'}
                      </span>
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
