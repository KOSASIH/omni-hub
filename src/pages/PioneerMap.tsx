import React, { useMemo, useState } from 'react'
import {
  Clock,
  Globe2,
  MapPin,
  Navigation,
  ShieldCheck,
  ShoppingBag,
  Star,
  Store,
} from 'lucide-react'
import { useOmni } from '../context/OmniContext'
import type { PioneerMerchantPin } from '../types/omni'

type MapFilter = 'near' | 'top' | 'newest'

export const PioneerMap: React.FC = () => {
  const { products, setActiveModule } = useOmni()
  const [filter, setFilter] = useState<MapFilter>('near')
  const [selectedCityId, setSelectedCityId] = useState<string>('pin-bandung')

  const pins = useMemo<PioneerMerchantPin[]>(() => {
    const kosasihWatch = products.find((p) => p.id === 'prod-2')?.price ?? 74.0
    const kosasihRpc = products.find((p) => p.id === 'prod-11')?.price ?? 54.0
    const budiAudio = products.find((p) => p.id === 'prod-1')?.price ?? 38.5
    const budiCharger = products.find((p) => p.id === 'prod-12')?.price ?? 16.5

    return [
      {
        id: 'pin-bandung',
        city: 'Bandung',
        country: 'Indonesia',
        merchantName: 'Kosasih Node & Tech Studio',
        handle: '@kosasih',
        rating: 4.9,
        trustScore: 98,
        distanceKm: 12,
        joinedAt: '2026-09-18',
        coordinates: { x: 804, y: 286 },
        products: [
          { title: 'Chronos Titanium Sapphire Watch', price: kosasihWatch },
          { title: '1-Year Cloud RPC & Webhook Relay', price: kosasihRpc },
          { title: 'Meridian Selvedge Cargo Trousers', price: 24.5 },
        ],
      },
      {
        id: 'pin-jakarta',
        city: 'Jakarta',
        country: 'Indonesia',
        merchantName: 'BudiPay Flagship Escrow Hub',
        handle: '@budi',
        rating: 4.9,
        trustScore: 95,
        distanceKm: 148,
        joinedAt: '2026-08-04',
        coordinates: { x: 774, y: 266 },
        products: [
          { title: 'Aether Studio ANC Wireless Headphones', price: budiAudio },
          { title: 'GaN 140W 4-Port Desk Charger', price: budiCharger },
          { title: 'Gayo Single-Origin Pour-Over Kit', price: 12.4 },
        ],
      },
      {
        id: 'pin-hanoi',
        city: 'Hanoi',
        country: 'Vietnam',
        merchantName: 'Red River Craft & Roast',
        handle: '@linh_hanoi',
        rating: 4.8,
        trustScore: 93,
        distanceKm: 2980,
        joinedAt: '2026-11-12',
        coordinates: { x: 786, y: 186 },
        products: [
          { title: 'Highland Arabica Cold-Brew Kit', price: 14.0 },
          { title: 'Bamboo Mechanical Wrist Rest', price: 18.5 },
          { title: 'Silk Artisan Travel Organizer', price: 22.0 },
        ],
      },
      {
        id: 'pin-manila',
        city: 'Manila',
        country: 'Philippines',
        merchantName: 'Luzon Digital & Gaming Depot',
        handle: '@marco_mnl',
        rating: 5.0,
        trustScore: 96,
        distanceKm: 2640,
        joinedAt: '2026-10-25',
        coordinates: { x: 842, y: 204 },
        products: [
          { title: 'Custom Keycap Artisan Set', price: 19.5 },
          { title: '10Gbps Mesh Router Node Kit', price: 62.0 },
          { title: 'USB-C Braided Studio Cable', price: 8.5 },
        ],
      },
      {
        id: 'pin-lagos',
        city: 'Lagos',
        country: 'Nigeria',
        merchantName: 'Eko Pioneer Commerce Guild',
        handle: '@ade_lagos',
        rating: 4.8,
        trustScore: 92,
        distanceKm: 11420,
        joinedAt: '2026-11-28',
        coordinates: { x: 514, y: 228 },
        products: [
          { title: 'Solar Powerbank 30,000mAh Node Edition', price: 34.0 },
          { title: 'Handcrafted Leather Hardware Pouch', price: 21.0 },
          { title: 'Merchant QR POS Stand', price: 15.0 },
        ],
      },
    ]
  }, [products])

  const filteredPins = useMemo(() => {
    const copy = [...pins]
    if (filter === 'near') {
      return copy.sort((a, b) => a.distanceKm - b.distanceKm)
    }
    if (filter === 'top') {
      return copy.sort((a, b) => b.rating - a.rating || b.trustScore - a.trustScore)
    }
    return copy.sort((a, b) => new Date(b.joinedAt).getTime() - new Date(a.joinedAt).getTime())
  }, [pins, filter])

  const selectedMerchant = useMemo(
    () => pins.find((p) => p.id === selectedCityId) || filteredPins[0],
    [pins, filteredPins, selectedCityId]
  )

  return (
    <div className="space-y-6">
      {/* Header + Filter Bar */}
      <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#22d3ee]">Global Verified Pioneer Merchants</p>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            OMNI Pioneer Map
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Discover escrow-verified merchant hubs across Bandung, Jakarta, Manila, Lagos, and Hanoi.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'near', label: 'Near Me', icon: Navigation },
              { id: 'top', label: 'Top Rated', icon: Star },
              { id: 'newest', label: 'Newest', icon: Clock },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = filter === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                className={`h-9 px-3.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'omni-gradient-bg text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-[#0f0f19] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-white/10 hover:border-[#a855f7]/40'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            )
          })}
        </div>
      </section>

      {/* Main Map + Selected Merchant Panel */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Stylized World Map SVG */}
        <div className="xl:col-span-2 rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              <Globe2 className="h-4 w-4 text-[#22d3ee]" />
              <span>Click any city beacon to inspect merchant inventory &amp; trust profile</span>
            </div>
            <span className="text-xs font-mono text-[#a855f7] tabular-nums">
              {filteredPins.length} Active Hubs
            </span>
          </div>

          <div className="relative rounded-xl overflow-hidden bg-[#0a0a14] border border-white/10">
            <svg
              viewBox="0 0 1000 440"
              className="w-full h-auto block select-none"
              role="img"
              aria-label="Global Pioneer Merchant Map"
            >
              <defs>
                <radialGradient id="mapGlow" cx="65%" cy="52%" r="55%">
                  <stop offset="0%" stopColor="#a855f7" stopOpacity="0.20" />
                  <stop offset="60%" stopColor="#22d3ee" stopOpacity="0.08" />
                  <stop offset="100%" stopColor="#0a0a14" stopOpacity="0" />
                </radialGradient>
                <linearGradient id="continentFill" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#1e1b33" />
                  <stop offset="100%" stopColor="#132238" />
                </linearGradient>
                <linearGradient id="arcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#a855f7" stopOpacity="0.65" />
                  <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.85" />
                </linearGradient>
              </defs>

              <rect width="1000" height="440" fill="#0a0a14" />
              <rect width="1000" height="440" fill="url(#mapGlow)" />

              {/* Latitude / Longitude Grid */}
              {[80, 150, 220, 290, 360].map((y) => (
                <line
                  key={`lat-${y}`}
                  x1="0"
                  y1={y}
                  x2="1000"
                  y2={y}
                  stroke="rgba(255,255,255,0.045)"
                  strokeDasharray="4 6"
                />
              ))}
              {[120, 260, 400, 540, 680, 820].map((x) => (
                <line
                  key={`lon-${x}`}
                  x1={x}
                  y1="0"
                  x2={x}
                  y2="440"
                  stroke="rgba(255,255,255,0.045)"
                  strokeDasharray="4 6"
                />
              ))}

              {/* Stylized Continents */}
              <g fill="url(#continentFill)" stroke="rgba(168,85,247,0.22)" strokeWidth="1">
                {/* North America */}
                <path d="M95,70 L210,55 L295,88 L272,145 L220,178 L185,205 L145,180 L110,125 Z" />
                {/* South America */}
                <path d="M228,225 L290,235 L322,295 L286,375 L252,395 L230,320 Z" />
                {/* Europe */}
                <path d="M452,72 L555,62 L585,105 L535,136 L462,128 Z" />
                {/* Africa */}
                <path d="M456,154 L548,148 L595,208 L568,312 L525,355 L490,290 L446,218 Z" />
                {/* Asia Mainland */}
                <path d="M578,68 L795,55 L872,102 L845,168 L770,192 L695,186 L618,162 L580,124 Z" />
                {/* Maritime SE Asia (Sumatra/Java/Borneo/Philippines) */}
                <path d="M742,240 L792,262 L818,284 L778,288 L745,264 Z" />
                <path d="M826,186 L854,194 L852,222 L830,214 Z" />
                {/* Australia */}
                <path d="M792,315 L882,306 L908,358 L850,382 L798,356 Z" />
              </g>

              {/* Trade Network Arcs from Bandung Hub */}
              {pins
                .filter((p) => p.id !== 'pin-bandung')
                .map((p) => {
                  const cx = (804 + p.coordinates.x) / 2
                  const cy = Math.min(804, p.coordinates.y) - 38
                  return (
                    <path
                      key={`arc-${p.id}`}
                      d={`M 804 286 Q ${cx} ${Math.max(40, cy)} ${p.coordinates.x} ${p.coordinates.y}`}
                      fill="none"
                      stroke="url(#arcGrad)"
                      strokeWidth="1.25"
                      strokeDasharray="4 4"
                      opacity="0.55"
                    />
                  )
                })}

              {/* Interactive Merchant City Pins */}
              {filteredPins.map((pin) => {
                const isSelected = selectedMerchant?.id === pin.id
                return (
                  <g
                    key={pin.id}
                    onClick={() => setSelectedCityId(pin.id)}
                    className="cursor-pointer"
                  >
                    {isSelected && (
                      <circle
                        cx={pin.coordinates.x}
                        cy={pin.coordinates.y}
                        r="22"
                        fill="none"
                        stroke="#22d3ee"
                        strokeWidth="1.5"
                        opacity="0.7"
                      />
                    )}
                    <circle
                      cx={pin.coordinates.x}
                      cy={pin.coordinates.y}
                      r={isSelected ? 13 : 9}
                      fill={isSelected ? 'rgba(34,211,238,0.28)' : 'rgba(168,85,247,0.26)'}
                    />
                    <circle
                      cx={pin.coordinates.x}
                      cy={pin.coordinates.y}
                      r={isSelected ? 6.5 : 5}
                      fill={isSelected ? '#22d3ee' : '#a855f7'}
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />
                    <text
                      x={pin.coordinates.x + (pin.city === 'Jakarta' ? -48 : 11)}
                      y={pin.coordinates.y + (pin.city === 'Bandung' ? 14 : 4)}
                      fill={isSelected ? '#22d3ee' : '#e2e8f0'}
                      fontSize="11"
                      fontWeight={isSelected ? '700' : '600'}
                    >
                      {pin.city}
                    </text>
                  </g>
                )
              })}
            </svg>
          </div>
        </div>

        {/* Selected Merchant Detail Panel */}
        <div className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 flex flex-col justify-between gap-5">
          {selectedMerchant && (
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-medium text-[#22d3ee]">
                    <MapPin className="h-3.5 w-3.5" />
                    <span>
                      {selectedMerchant.city}, {selectedMerchant.country}
                    </span>
                  </div>
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    {selectedMerchant.merchantName}
                  </h2>
                  <p className="text-xs font-mono text-slate-500">{selectedMerchant.handle}</p>
                </div>
                <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 tabular-nums">
                  {selectedMerchant.rating.toFixed(1)} ★
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10">
                  <span className="text-[11px] text-slate-500 block">Distance</span>
                  <span className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                    {selectedMerchant.distanceKm.toLocaleString()} km
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10">
                  <span className="text-[11px] text-slate-500 block">Trust Score</span>
                  <span className="text-sm font-bold text-[#22d3ee] tabular-nums inline-flex items-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {selectedMerchant.trustScore}/100
                  </span>
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Featured Merchant Products
                </p>
                <div className="space-y-2">
                  {selectedMerchant.products.map((prod) => (
                    <div
                      key={prod.title}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 flex items-center justify-between gap-3"
                    >
                      <span className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                        {prod.title}
                      </span>
                      <span className="text-xs font-bold text-[#a855f7] whitespace-nowrap tabular-nums">
                        {prod.price.toFixed(2)} Pi
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setActiveModule('market')}
            className="h-10 w-full rounded-xl text-xs font-semibold text-white omni-gradient-bg flex items-center justify-center gap-2 cursor-pointer"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Shop in OMNI Market Escrow</span>
          </button>
        </div>
      </section>

      {/* Filtered Directory Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
        {filteredPins.map((pin) => {
          const active = selectedMerchant?.id === pin.id
          return (
            <button
              key={pin.id}
              type="button"
              onClick={() => setSelectedCityId(pin.id)}
              className={`text-left rounded-2xl p-4 border transition-all cursor-pointer space-y-2 ${
                active
                  ? 'bg-[#a855f7]/10 border-[#22d3ee]/60 shadow-sm'
                  : 'bg-white dark:bg-[#16161f] border-slate-200 dark:border-white/10 hover:border-[#a855f7]/40'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#22d3ee]">
                  <Store className="h-3.5 w-3.5" />
                  {pin.city}
                </span>
                <span className="text-xs font-bold text-amber-500 tabular-nums">
                  {pin.rating.toFixed(1)}
                </span>
              </div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                {pin.merchantName}
              </p>
              <div className="flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                <span>{pin.products.length} products</span>
                <span>{pin.distanceKm.toLocaleString()} km away</span>
              </div>
            </button>
          )
        })}
      </section>
    </div>
  )
}
