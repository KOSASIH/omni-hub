import React, { useMemo, useState } from 'react'
import {
  CheckCircle2,
  MapPin,
  Package,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  Upload,
  X,
} from 'lucide-react'
import { useOmni } from '../context/OmniContext'
import { safeFetchJson } from '../lib/safeFetch'
import type { BankState, EscrowOrder, EscrowStage, MarketCategory, MarketProduct } from '../types/omni'

const CATEGORIES: MarketCategory[] = [
  'All',
  'Electronics',
  'Fashion',
  'Food',
  'Digital Services',
  'Gaming',
]

const ESCROW_STEPS: EscrowStage[] = [
  'Escrow Funded',
  'Seller Shipped',
  'Buyer Confirmed',
  'Funds Released',
]

const ProductFallbackArtwork: React.FC<{ product: MarketProduct }> = ({ product }) => {
  const gradMap = {
    violet: 'from-[#a855f7]/25 via-[#16161f] to-[#0f0f19]',
    cyan: 'from-[#22d3ee]/25 via-[#16161f] to-[#0f0f19]',
    emerald: 'from-emerald-500/20 via-[#16161f] to-[#0f0f19]',
    amber: 'from-amber-500/20 via-[#16161f] to-[#0f0f19]',
  }
  return (
    <div
      className={`w-full h-full bg-gradient-to-br ${gradMap[product.accentTone]} flex flex-col items-center justify-center p-6 text-center relative overflow-hidden`}
    >
      <svg
        viewBox="0 0 120 120"
        className="w-20 h-20 opacity-75 text-[#22d3ee]"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      >
        <rect x="20" y="20" width="80" height="80" rx="16" strokeOpacity="0.4" />
        <circle cx="60" cy="60" r="22" stroke="#a855f7" />
        <path d="M48 60h24M60 48v24" stroke="#22d3ee" />
      </svg>
      <span className="mt-2 text-[11px] font-mono text-slate-400 uppercase tracking-wider">
        {product.category}
      </span>
    </div>
  )
}

export const Market: React.FC = () => {
  const {
    products,
    escrowOrders,
    setEscrowOrders,
    setBankState,
    addCustomProduct,
    notify,
  } = useOmni()

  const [category, setCategory] = useState<MarketCategory>('All')
  const [searchTerm, setSearchTerm] = useState('')
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'rating'>('featured')
  const [selectedProduct, setSelectedProduct] = useState<MarketProduct | null>(null)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [activeTab, setActiveTab] = useState<'catalog' | 'escrow'>('catalog')

  // Create Listing Form State
  const [newTitle, setNewTitle] = useState('')
  const [newPrice, setNewPrice] = useState('')
  const [newCategory, setNewCategory] = useState<Exclude<MarketCategory, 'All'>>('Electronics')
  const [newLocation, setNewLocation] = useState('Jakarta, Indonesia')
  const [newDesc, setNewDesc] = useState('')
  const [newPhotoData, setNewPhotoData] = useState<string>('')
  const [creatingListing, setCreatingListing] = useState(false)
  const [buyingId, setBuyingId] = useState<string | null>(null)

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase()
    const base = products.filter((p) => {
      const catMatch = category === 'All' || p.category === category
      const qMatch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.seller.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q)
      return catMatch && qMatch
    })
    if (sortBy === 'price-asc') return [...base].sort((a, b) => a.price - b.price)
    if (sortBy === 'price-desc') return [...base].sort((a, b) => b.price - a.price)
    if (sortBy === 'rating') return [...base].sort((a, b) => b.rating - a.rating)
    return base
  }, [products, category, searchTerm, sortBy])

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') setNewPhotoData(reader.result)
    }
    reader.readAsDataURL(file)
  }

  const handleCreateListing = async (e: React.FormEvent) => {
    e.preventDefault()
    setCreatingListing(true)
    try {
      const res = await safeFetchJson<{ listing: MarketProduct }>('/api/market/listings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTitle,
          price: Number(newPrice),
          category: newCategory,
          location: newLocation,
          description: newDesc,
          imageUrl: newPhotoData,
        }),
      })
      if (!res.ok || !res.data) {
        notify(res.error || 'Failed to publish listing', 'error')
        return
      }
      addCustomProduct(res.data.listing)
      setNewTitle('')
      setNewPrice('')
      setNewDesc('')
      setNewPhotoData('')
      setShowCreateForm(false)
      notify(`Listed "${res.data.listing.title}" on Omni Market`)
    } finally {
      setCreatingListing(false)
    }
  }

  const handleBuyWithEscrow = async (product: MarketProduct) => {
    setBuyingId(product.id)
    try {
      const res = await safeFetchJson<{ escrowOrders: EscrowOrder[]; bankState: BankState }>(
        '/api/market/escrow',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            productId: product.id,
            productTitle: product.title,
            amount: product.price,
            seller: product.seller,
          }),
        }
      )
      if (!res.ok || !res.data) {
        notify(res.error || 'Escrow purchase failed', 'error')
        return
      }
      setEscrowOrders(res.data.escrowOrders)
      setBankState(res.data.bankState)
      setSelectedProduct(null)
      setActiveTab('escrow')
      notify(`Escrow funded (${product.price} Pi held safely for ${product.title})`)
    } finally {
      setBuyingId(null)
    }
  }

  const advanceEscrow = async (orderId: string) => {
    const res = await safeFetchJson<{
      escrowOrders: EscrowOrder[]
      bankState: BankState
      order: EscrowOrder
    }>(`/api/market/escrow/${orderId}`, { method: 'PATCH' })
    if (!res.ok || !res.data) {
      notify(res.error || 'Could not update escrow stage', 'error')
      return
    }
    setEscrowOrders(res.data.escrowOrders)
    setBankState(res.data.bankState)
    notify(`Escrow ${orderId} updated to: ${res.data.order.stage}`)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              Omni Market
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Escrow-protected peer-to-peer commerce · Buyer funds stay locked until delivery confirmation
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0f0f19]">
              <button
                type="button"
                onClick={() => setActiveTab('catalog')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                  activeTab === 'catalog'
                    ? 'bg-white dark:bg-[#232333] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500'
                }`}
              >
                Catalog ({products.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('escrow')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                  activeTab === 'escrow'
                    ? 'bg-white dark:bg-[#232333] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500'
                }`}
              >
                Escrow Orders ({escrowOrders.length})
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowCreateForm(true)}
              className="h-9 px-4 rounded-xl text-xs font-semibold text-white omni-gradient-bg flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Create Listing</span>
            </button>
          </div>
        </div>

        {activeTab === 'catalog' && (
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    category === cat
                      ? 'omni-gradient-bg text-white'
                      : 'bg-slate-100 dark:bg-[#0f0f19] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2.5">
              <div className="relative flex-1 sm:w-56">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Filter products..."
                  className="w-full h-9 pl-8 pr-3 rounded-xl text-xs bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-[#a855f7]"
                />
              </div>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                aria-label="Sort products"
                className="h-9 px-3 rounded-xl text-xs bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none"
              >
                <option value="featured">Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating">Top Rated</option>
              </select>
            </div>
          </div>
        )}
      </section>

      {/* CATALOG GRID */}
      {activeTab === 'catalog' ? (
        filteredProducts.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-12 text-center space-y-2">
            <p className="text-sm text-slate-500">No products match your search or category.</p>
            <button
              type="button"
              onClick={() => {
                setCategory('All')
                setSearchTerm('')
              }}
              className="text-xs text-[#22d3ee] hover:underline cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((product) => (
              <div
                key={product.id}
                onClick={() => setSelectedProduct(product)}
                className="group rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 overflow-hidden hover:-translate-y-0.5 hover:border-[#a855f7]/50 transition-all cursor-pointer flex flex-col"
              >
                <div className="aspect-[4/3] w-full bg-[#0f0f19] overflow-hidden relative">
                  {product.imageUrl ? (
                    <img
                      src={product.imageUrl}
                      alt={product.title}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  ) : (
                    <ProductFallbackArtwork product={product} />
                  )}
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <p className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {product.category} · {product.seller}
                    </p>
                    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white line-clamp-1">
                      {product.title}
                    </h3>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-white/5">
                    <span className="font-mono text-base font-bold text-[#22d3ee] tabular-nums">
                      {product.price.toFixed(2)} Pi
                    </span>
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Star className="h-3.5 w-3.5 text-amber-400 fill-amber-400" />
                        {product.rating.toFixed(1)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate max-w-[110px]">{product.location}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        /* ESCROW ORDERS TIMELINE */
        <div className="space-y-4">
          {escrowOrders.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-10 text-center text-sm text-slate-500">
              No active escrow orders yet. Purchase any product to see escrow protection in action.
            </div>
          ) : (
            escrowOrders.map((order) => {
              const currentIdx = ESCROW_STEPS.indexOf(order.stage)
              return (
                <div
                  key={order.id}
                  className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-mono text-[#22d3ee]">
                        {order.id} · Tracking {order.trackingCode}
                      </p>
                      <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                        {order.productTitle}
                      </h3>
                      <p className="text-xs text-slate-500">
                        Buyer {order.buyer} · Seller {order.seller} · Amount{' '}
                        <span className="font-mono font-semibold text-slate-900 dark:text-white">
                          {order.amount.toFixed(2)} Pi
                        </span>
                      </p>
                    </div>

                    {currentIdx < ESCROW_STEPS.length - 1 ? (
                      <button
                        type="button"
                        onClick={() => advanceEscrow(order.id)}
                        className="h-10 px-4 rounded-xl text-xs font-semibold text-white omni-gradient-bg shrink-0 cursor-pointer"
                      >
                        {order.stage === 'Escrow Funded'
                          ? 'Simulate Seller Shipped'
                          : order.stage === 'Seller Shipped'
                            ? 'Confirm Package Received'
                            : 'Release Funds to Seller'}
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-500">
                        <CheckCircle2 className="h-4 w-4" /> Settled & Released
                      </span>
                    )}
                  </div>

                  {/* 4-Step Timeline */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                    {ESCROW_STEPS.map((step, idx) => {
                      const done = idx <= currentIdx
                      return (
                        <div
                          key={step}
                          className={`p-3 rounded-xl border text-xs ${
                            done
                              ? 'bg-[#a855f7]/10 border-[#a855f7]/40 text-slate-900 dark:text-white'
                              : 'bg-slate-50 dark:bg-[#0f0f19] border-slate-200 dark:border-white/10 text-slate-500'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 font-semibold">
                            {idx === 0 && <ShieldCheck className="h-3.5 w-3.5 text-[#22d3ee]" />}
                            {idx === 1 && <Truck className="h-3.5 w-3.5 text-[#a855f7]" />}
                            {idx === 2 && <Package className="h-3.5 w-3.5 text-[#22d3ee]" />}
                            {idx === 3 && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />}
                            <span>{step}</span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })
          )}
        </div>
      )}

      {/* PRODUCT DETAIL MODAL */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/15 overflow-hidden shadow-2xl">
            <div className="grid grid-cols-1 md:grid-cols-2">
              <div className="aspect-[4/3] md:aspect-auto bg-[#0f0f19]">
                {selectedProduct.imageUrl ? (
                  <img
                    src={selectedProduct.imageUrl}
                    alt={selectedProduct.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <ProductFallbackArtwork product={selectedProduct} />
                )}
              </div>
              <div className="p-6 flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-mono text-[#22d3ee]">{selectedProduct.category}</span>
                    <button
                      type="button"
                      onClick={() => setSelectedProduct(null)}
                      aria-label="Close product modal"
                      className="text-slate-400 hover:text-white cursor-pointer"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                  <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                    {selectedProduct.title}
                  </h2>
                  <p className="font-mono text-2xl font-bold omni-gradient-text tabular-nums">
                    {selectedProduct.price.toFixed(2)} Pi
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {selectedProduct.description}
                  </p>

                  <div className="pt-2 border-t border-slate-200 dark:border-white/10 space-y-1 text-xs text-slate-500">
                    <p className="flex items-center gap-1.5">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                      <span>
                        Seller {selectedProduct.seller} · Trust Score {selectedProduct.sellerTrustScore}/100
                      </span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-[#a855f7]" />
                      <span>{selectedProduct.location}</span>
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={buyingId === selectedProduct.id}
                  onClick={() => handleBuyWithEscrow(selectedProduct)}
                  className="w-full h-11 rounded-xl text-sm font-semibold text-white omni-gradient-bg flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ShoppingBag className="h-4 w-4" />
                  <span>
                    {buyingId === selectedProduct.id
                      ? 'Funding Escrow...'
                      : 'Buy Now with Escrow Protection'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CREATE LISTING MODAL */}
      {showCreateForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/15 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Create Marketplace Listing
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                aria-label="Close listing modal"
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateListing} className="space-y-3.5">
              <div>
                <label className="block text-xs text-slate-500 mb-1">Product Title</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Wireless Mechanical Keypad"
                  className="w-full h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Price (Pi)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    required
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    placeholder="25.0"
                    className="w-full h-10 px-3 rounded-xl text-sm font-mono bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Category</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as any)}
                    className="w-full h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white"
                  >
                    {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-500 mb-1">Location</label>
                <input
                  type="text"
                  value={newLocation}
                  onChange={(e) => setNewLocation(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-500 mb-1">Product Photo (Optional)</label>
                <label className="h-10 px-3 rounded-xl text-xs bg-slate-50 dark:bg-[#0f0f19] border border-dashed border-slate-300 dark:border-white/20 flex items-center gap-2 text-slate-500 cursor-pointer">
                  <Upload className="h-4 w-4 text-[#22d3ee]" />
                  <span>{newPhotoData ? 'Photo attached' : 'Upload image file'}</span>
                  <input type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
                </label>
              </div>

              <div>
                <label className="block text-xs text-slate-500 mb-1">Description</label>
                <textarea
                  rows={3}
                  required
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Condition, specifications, shipping timeline..."
                  className="w-full p-3 rounded-xl text-sm bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white"
                />
              </div>

              <button
                type="submit"
                disabled={creatingListing}
                className="w-full h-11 rounded-xl text-sm font-semibold text-white omni-gradient-bg cursor-pointer"
              >
                {creatingListing ? 'Publishing...' : 'Publish Escrow Listing'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
