import React, { useState } from 'react'
import {
  ArrowDownToLine,
  Check,
  Edit3,
  Package,
  ShoppingBag,
  Star,
  Store,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useOmni } from '../context/OmniContext'
import { safeFetchJson } from '../lib/safeFetch'
import type { BankState, MerchantState } from '../types/omni'

export const MerchantDashboard: React.FC = () => {
  const {
    products,
    escrowOrders,
    merchantState,
    setMerchantState,
    setBankState,
    setActiveModule,
    notify,
  } = useOmni()

  const [editingId, setEditingId] = useState<string | null>(null)
  const [editPrice, setEditPrice] = useState('')
  const [editStock, setEditStock] = useState('')
  const [savingId, setSavingId] = useState<string | null>(null)
  const [withdrawing, setWithdrawing] = useState(false)

  const sellerHandle = merchantState?.seller || '@kosasih'
  const myProducts = products.filter(
    (p) => p.seller.toLowerCase() === sellerHandle.toLowerCase()
  )
  const merchantOrdersCount =
    (merchantState?.totalOrders ?? 47) +
    escrowOrders.filter((o) => o.seller.toLowerCase() === sellerHandle.toLowerCase()).length

  const startEditing = (id: string, price: number, stock: number) => {
    setEditingId(id)
    setEditPrice(String(price))
    setEditStock(String(stock))
  }

  const handleSaveEdit = async (id: string) => {
    const parsedPrice = Number(editPrice)
    const parsedStock = Number(editStock)
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      notify('Enter a valid positive price.', 'error')
      return
    }
    if (!Number.isFinite(parsedStock) || parsedStock < 0) {
      notify('Stock cannot be negative.', 'error')
      return
    }
    setSavingId(id)
    try {
      const res = await safeFetchJson<{ merchantState: MerchantState }>(
        `/api/merchant/product/${id}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ price: parsedPrice, stock: parsedStock }),
        }
      )
      if (!res.ok || !res.data) {
        notify(res.error || 'Could not update product.', 'error')
        return
      }
      setMerchantState(res.data.merchantState)
      setEditingId(null)
      notify('Product price & inventory updated.')
    } finally {
      setSavingId(null)
    }
  }

  const handleDeleteProduct = async (id: string, title: string) => {
    setSavingId(id)
    try {
      const res = await safeFetchJson<{ merchantState: MerchantState }>(
        `/api/merchant/product/${id}`,
        { method: 'DELETE' }
      )
      if (!res.ok || !res.data) {
        notify(res.error || 'Could not remove listing.', 'error')
        return
      }
      setMerchantState(res.data.merchantState)
      notify(`Deleted "${title}" from store inventory.`, 'info')
    } finally {
      setSavingId(null)
    }
  }

  const handleWithdrawToBank = async () => {
    setWithdrawing(true)
    try {
      const res = await safeFetchJson<{
        withdrawn: number
        merchantState: MerchantState
        bankState: BankState
      }>('/api/merchant/withdraw', { method: 'POST' })
      if (!res.ok || !res.data) {
        notify(res.error || 'No withdrawable earnings available.', 'error')
        return
      }
      setMerchantState(res.data.merchantState)
      setBankState(res.data.bankState)
      notify(`Withdrew ${res.data.withdrawn.toFixed(2)} Pi to OMNI Bank available balance.`)
    } finally {
      setWithdrawing(false)
    }
  }

  const chartData = merchantState?.dailySales7d || [
    { day: 'Mon', salesPi: 112, orders: 5 },
    { day: 'Tue', salesPi: 148.5, orders: 7 },
    { day: 'Wed', salesPi: 96, orders: 4 },
    { day: 'Thu', salesPi: 215, orders: 9 },
    { day: 'Fri', salesPi: 174.2, orders: 8 },
    { day: 'Sat', salesPi: 242.8, orders: 11 },
    { day: 'Sun', salesPi: 186.4, orders: 8 },
  ]

  const withdrawable = merchantState?.withdrawableBalance ?? 248.5

  return (
    <div className="space-y-6">
      {/* Header + Withdraw Earnings CTA */}
      <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#22d3ee]">
            Verified Storefront · {sellerHandle}
          </p>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <Store className="h-6 w-6 text-[#a855f7]" />
            <span>Merchant Dashboard Pro</span>
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Track 7-day sales velocity, adjust product pricing & inventory, and settle earnings to OMNI Bank.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10">
            <p className="text-[11px] text-slate-500">Withdrawable Balance</p>
            <p className="font-mono text-base font-bold text-[#22d3ee] tabular-nums">
              {withdrawable.toFixed(2)} Pi
            </p>
          </div>
          <button
            type="button"
            disabled={withdrawing || withdrawable <= 0}
            onClick={handleWithdrawToBank}
            className="h-11 px-5 rounded-xl text-xs font-semibold text-white omni-gradient-bg disabled:opacity-50 flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowDownToLine className="h-4 w-4" />
            <span>{withdrawing ? 'Transferring...' : 'Withdraw Earnings to OMNI Bank'}</span>
          </button>
        </div>
      </section>

      {/* 4 KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-5 flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs text-slate-500 dark:text-slate-400">Total Sales Today (Pi)</p>
            <p className="font-display text-2xl font-bold text-slate-900 dark:text-white font-mono tabular-nums">
              {(merchantState?.salesTodayPi ?? 186.4).toFixed(2)} Pi
            </p>
            <p className="text-xs text-emerald-500">+14.2% vs yesterday</p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-[#a855f7]/15 border border-[#a855f7]/30 flex items-center justify-center">
            <TrendingUp className="h-5 w-5 text-[#22d3ee]" />
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-5 flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs text-slate-500 dark:text-slate-400">Total Orders</p>
            <p className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
              {merchantOrdersCount}
            </p>
            <p className="text-xs text-slate-500">98.4% escrow completion</p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-[#22d3ee]/15 border border-[#22d3ee]/30 flex items-center justify-center">
            <ShoppingBag className="h-5 w-5 text-[#a855f7]" />
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-5 flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs text-slate-500 dark:text-slate-400">Active Listings</p>
            <p className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
              {myProducts.length}
            </p>
            <p className="text-xs text-slate-500">Published by {sellerHandle}</p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-[#a855f7]/15 border border-[#a855f7]/30 flex items-center justify-center">
            <Package className="h-5 w-5 text-[#22d3ee]" />
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-5 flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs text-slate-500 dark:text-slate-400">Merchant Rating</p>
            <p className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
              {(merchantState?.rating ?? 4.9).toFixed(1)}
            </p>
            <p className="text-xs text-amber-400">Top Rated Seller Badge</p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center">
            <Star className="h-5 w-5 text-amber-400 fill-amber-400" />
          </div>
        </div>
      </section>

      {/* Last 7 Days Sales Bar Chart */}
      <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Last 7 Days Sales (Pi)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Daily settled & pending escrow sales volume for {sellerHandle}
            </p>
          </div>
          <span className="text-xs font-mono text-[#22d3ee] tabular-nums">
            7-Day Total: {chartData.reduce((s, d) => s + d.salesPi, 0).toFixed(2)} Pi
          </span>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
              <defs>
                <linearGradient id="merchantBarGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.95} />
                  <stop offset="100%" stopColor="#a855f7" stopOpacity={0.85} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" vertical={false} />
              <XAxis
                dataKey="day"
                tick={{ fill: '#94a3b8', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: '#94a3b8', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f0f19',
                  borderColor: 'rgba(168,85,247,0.35)',
                  borderRadius: '12px',
                  fontSize: '12px',
                  color: '#f8fafc',
                }}
              />
              <Bar dataKey="salesPi" name="Sales (Pi)" fill="url(#merchantBarGrad)" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* My Products Table */}
      <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              My Products ({myProducts.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Edit stock levels, update Pi pricing, or delete storefront listings in real time.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveModule('market')}
            className="h-9 px-3.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-200 hover:border-[#a855f7]/40 whitespace-nowrap shrink-0 cursor-pointer"
          >
            View in Omni Market
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-white/10 text-xs text-slate-500 dark:text-slate-400">
                <th className="py-3 px-5 font-medium">Product</th>
                <th className="py-3 px-4 font-medium">Category</th>
                <th className="py-3 px-4 font-medium text-right">Stock</th>
                <th className="py-3 px-4 font-medium text-right">Price (Pi)</th>
                <th className="py-3 px-5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-white/5 text-sm">
              {myProducts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-sm text-slate-500">
                    No active products for {sellerHandle}. Create a listing in Omni Market to manage inventory here.
                  </td>
                </tr>
              ) : (
                myProducts.map((product) => {
                  const isEditing = editingId === product.id
                  const stockVal = product.stock ?? 10
                  return (
                    <tr
                      key={product.id}
                      className="hover:bg-slate-50 dark:hover:bg-white/[0.02]"
                    >
                      <td className="py-3.5 px-5">
                        <p className="font-medium text-slate-900 dark:text-white">
                          {product.title}
                        </p>
                        <p className="text-xs text-slate-500">{product.location}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-500 dark:text-slate-400">
                        {product.category}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums">
                        {isEditing ? (
                          <input
                            type="number"
                            min="0"
                            aria-label="Edit stock"
                            value={editStock}
                            onChange={(e) => setEditStock(e.target.value)}
                            className="w-20 h-8 px-2 rounded-lg text-right bg-slate-100 dark:bg-[#0f0f19] border border-[#a855f7] text-slate-900 dark:text-white"
                          />
                        ) : (
                          <span
                            className={
                              stockVal <= 5 ? 'text-amber-500 font-semibold' : 'text-slate-700 dark:text-slate-300'
                            }
                          >
                            {stockVal} units
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold text-[#22d3ee] tabular-nums">
                        {isEditing ? (
                          <input
                            type="number"
                            step="0.1"
                            min="0.1"
                            aria-label="Edit price"
                            value={editPrice}
                            onChange={(e) => setEditPrice(e.target.value)}
                            className="w-24 h-8 px-2 rounded-lg text-right bg-slate-100 dark:bg-[#0f0f19] border border-[#22d3ee] text-slate-900 dark:text-white"
                          />
                        ) : (
                          `${product.price.toFixed(2)} Pi`
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        {isEditing ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={savingId === product.id}
                              onClick={() => handleSaveEdit(product.id)}
                              className="h-8 px-2.5 rounded-lg text-xs font-semibold text-white omni-gradient-bg inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>Save</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="h-8 px-2 rounded-lg text-xs bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-slate-300 cursor-pointer"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => startEditing(product.id, product.price, stockVal)}
                              className="h-8 px-2.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-[#22d3ee]/50 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Edit3 className="h-3 w-3 text-[#22d3ee]" />
                              <span>Edit Price / Stock</span>
                            </button>
                            <button
                              type="button"
                              disabled={savingId === product.id}
                              onClick={() => handleDeleteProduct(product.id, product.title)}
                              className="h-8 px-2.5 rounded-lg text-xs font-medium bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" />
                              <span>Delete</span>
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
