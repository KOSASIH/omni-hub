import React, { useMemo, useState } from 'react'
import {
  BadgeCheck,
  Calendar,
  Camera,
  Check,
  Copy,
  Edit3,
  MapPin,
  ShoppingBag,
  Star,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react'
import AuthModal from '../components/AuthModal'
import PioneerIdCard from '../components/PioneerIdCard'
import { useOmni } from '../context/OmniContext'
import productKeyboardImg from '../assets/images/market_gaming_keyboard_1796460260000.jpg'
import productNodeImg from '../assets/images/market_digital_node_kit_1796460260977.jpg'
import productCoffeeImg from '../assets/images/market_food_coffee_1796460259660.jpg'

type ProfileTab = 'listings' | 'transactions' | 'reviews'

const SEED_REVIEWS = [
  {
    id: 'rev-1',
    reviewer: '@budi',
    city: 'Jakarta, ID',
    rating: 5,
    item: 'Mechanical Keychron Pi Edition',
    date: '2 days ago',
    comment: 'Pengiriman super cepat ke Jakarta, escrow aman dan packing rapi!',
  },
  {
    id: 'rev-2',
    reviewer: '@dewa',
    city: 'Surabaya, ID',
    rating: 5,
    item: 'Hardware Node Raspberry Kit',
    date: '5 days ago',
    comment: 'Trusted Pioneer since 2019. Node kit langsung sinkron di port 31401.',
  },
  {
    id: 'rev-3',
    reviewer: '@maria_ph',
    city: 'Manila, PH',
    rating: 4.8,
    item: 'Bandung Roasted Espresso Beans',
    date: '1 week ago',
    comment: 'Great aroma and smooth escrow release. Highly recommended seller!',
  },
]

const PRESET_AVATARS = [
  { label: 'Default Monogram', url: '' },
  { label: 'Gaming Keyboard', url: productKeyboardImg },
  { label: 'Node Hardware', url: productNodeImg },
  { label: 'Bandung Coffee', url: productCoffeeImg },
]

export const Profile: React.FC = () => {
  const {
    userProfile,
    updateUserProfile,
    session,
    kycState,
    products,
    bankState,
    setActiveModule,
    notify,
  } = useOmni()

  const [activeTab, setActiveTab] = useState<ProfileTab>('listings')
  const [editing, setEditing] = useState(false)
  const [authOpen, setAuthOpen] = useState(false)

  const [formDisplayName, setFormDisplayName] = useState(userProfile.displayName)
  const [formBio, setFormBio] = useState(userProfile.bio)
  const [formLocation, setFormLocation] = useState(userProfile.location)
  const [formPhotoUrl, setFormPhotoUrl] = useState(userProfile.photoUrl)
  const [formEmergencyContact, setFormEmergencyContact] = useState(userProfile.emergencyContact)

  const openEditor = () => {
    setFormDisplayName(userProfile.displayName)
    setFormBio(userProfile.bio)
    setFormLocation(userProfile.location)
    setFormPhotoUrl(userProfile.photoUrl)
    setFormEmergencyContact(userProfile.emergencyContact)
    setEditing(true)
  }

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault()
    updateUserProfile({
      displayName: formDisplayName.trim() || 'Kosasih',
      bio: formBio.trim() || userProfile.bio,
      location: formLocation.trim() || 'Bandung, ID',
      photoUrl: formPhotoUrl.trim(),
      emergencyContact: formEmergencyContact.trim() || userProfile.emergencyContact,
    })
    setEditing(false)
    notify('Profile updated & saved instantly!')
  }

  const handleCopyWallet = async () => {
    try {
      await navigator.clipboard.writeText(session.walletAddress)
      notify('Wallet address copied to clipboard!')
    } catch {
      notify('Wallet: ' + session.walletAddress, 'info')
    }
  }

  const myListings = useMemo(() => {
    const handle = session.username || userProfile.username
    const matched = products.filter(
      (p) => p.seller.toLowerCase() === handle.toLowerCase() || p.seller.toLowerCase().includes('kosasih')
    )
    return matched.length > 0 ? matched : products.slice(0, 3)
  }, [products, session.username, userProfile.username])

  const myTransactions = useMemo(() => {
    return bankState?.transactions || []
  }, [bankState])

  const trustScore = kycState?.trustScore ?? 98
  const kycStatus = kycState?.status || 'VERIFIED'
  const shortWallet =
    session.walletAddress.length > 14
      ? `${session.walletAddress.slice(0, 9)}...${session.walletAddress.slice(-4)}`
      : session.walletAddress

  return (
    <div className="space-y-6">
      {/* Top Profile Banner */}
      <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
            {/* Clickable Editable Photo */}
            <button
              type="button"
              onClick={openEditor}
              title="Click to change profile photo"
              className="group relative h-24 w-24 rounded-2xl overflow-hidden omni-gradient-bg border-2 border-[#22d3ee]/50 flex items-center justify-center shrink-0 cursor-pointer shadow-lg"
            >
              {userProfile.photoUrl ? (
                <img
                  src={userProfile.photoUrl}
                  alt={userProfile.displayName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="font-display text-3xl font-bold text-white">
                  {userProfile.displayName.slice(0, 2).toUpperCase()}
                </span>
              )}
              <span className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-[11px] font-semibold gap-1">
                <Camera className="h-3.5 w-3.5" />
                Change
              </span>
            </button>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                  My Profile - {session.username || userProfile.username}
                </h1>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-sky-500/15 text-sky-400 border border-sky-400/35">
                  <BadgeCheck className="h-4 w-4 text-sky-400" />
                  <span>KYC {kycStatus}</span>
                </span>
              </div>

              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                {userProfile.displayName}{' '}
                <span className="text-slate-400 font-normal">({userProfile.username})</span>
              </p>

              <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
                {userProfile.bio}
              </p>

              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400 pt-1">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#22d3ee]" />
                  {userProfile.location}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-[#a855f7]" />
                  Joined: {userProfile.joined}
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono">
                  <Wallet className="h-3.5 w-3.5 text-emerald-400" />
                  {shortWallet}
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={openEditor}
              className="h-10 px-4 rounded-xl text-xs font-semibold text-white omni-gradient-bg flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Edit3 className="h-3.5 w-3.5" />
              <span>Edit Profile</span>
            </button>

            <button
              type="button"
              onClick={handleCopyWallet}
              className="h-10 px-4 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-200 hover:border-[#22d3ee]/50 flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5 text-[#22d3ee]" />
              <span>Copy Wallet Address</span>
            </button>

            <button
              type="button"
              onClick={() => setAuthOpen(true)}
              className="h-10 px-3.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-[#a855f7]/50 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserCheck className="h-3.5 w-3.5 text-[#a855f7]" />
              <span>Manage Session</span>
            </button>
          </div>
        </div>

        {/* Profile Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-2 border-t border-slate-200 dark:border-white/10">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10">
            <p className="text-[11px] text-slate-500">Total Transactions</p>
            <p className="font-display text-xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
              47
            </p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10">
            <p className="text-[11px] text-slate-500">Total Sales</p>
            <p className="font-display text-xl font-bold text-[#22d3ee] tabular-nums mt-1">
              1,429 Pi
            </p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10">
            <p className="text-[11px] text-slate-500">Seller Rating</p>
            <p className="font-display text-xl font-bold text-amber-400 tabular-nums mt-1 flex items-center gap-1">
              <Star className="h-4 w-4 fill-amber-400" />
              4.9/5
            </p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10">
            <p className="text-[11px] text-slate-500">Trust Score</p>
            <p className="font-display text-xl font-bold text-emerald-500 tabular-nums mt-1">
              {trustScore}/100
            </p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 col-span-2 sm:col-span-1">
            <p className="text-[11px] text-slate-500">Identity Status</p>
            <p className="font-display text-base font-bold text-sky-400 mt-1 flex items-center gap-1.5">
              <BadgeCheck className="h-4 w-4" />
              KYC {kycStatus}
            </p>
          </div>
        </div>
      </section>

      {/* Edit Profile Form */}
      {editing && (
        <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-[#a855f7]/50 p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Edit Profile
              </h2>
              <p className="text-xs text-slate-500">
                Changes update your Profile and Digital Pioneer ID Card immediately.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEditing(false)}
              aria-label="Close edit form"
              className="p-2 rounded-lg text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">
                  Display Name
                </label>
                <input
                  type="text"
                  value={formDisplayName}
                  onChange={(e) => setFormDisplayName(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-[#a855f7]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Location</label>
                <input
                  type="text"
                  value={formLocation}
                  onChange={(e) => setFormLocation(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-[#a855f7]"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Bio</label>
              <textarea
                rows={2}
                value={formBio}
                onChange={(e) => setFormBio(e.target.value)}
                className="w-full p-3 rounded-xl text-sm bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-[#a855f7]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">
                  Photo URL (optional)
                </label>
                <input
                  type="text"
                  value={formPhotoUrl}
                  onChange={(e) => setFormPhotoUrl(e.target.value)}
                  placeholder="Paste image URL or choose preset below"
                  className="w-full h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-[#a855f7]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">
                  ID Card Emergency Contact
                </label>
                <input
                  type="text"
                  value={formEmergencyContact}
                  onChange={(e) => setFormEmergencyContact(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-[#a855f7]"
                />
              </div>
            </div>

            {/* Quick Avatar Presets */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-500 mr-1">Quick Photo Presets:</span>
              {PRESET_AVATARS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setFormPhotoUrl(preset.url)}
                  className={`h-8 px-3 rounded-lg text-xs font-medium border cursor-pointer ${
                    formPhotoUrl === preset.url
                      ? 'omni-gradient-bg text-white border-transparent'
                      : 'bg-slate-100 dark:bg-[#0f0f19] border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="h-10 px-4 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-10 px-5 rounded-xl text-xs font-semibold text-white omni-gradient-bg flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="h-4 w-4" />
                <span>Save Changes</span>
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Embedded Pioneer ID Card */}
      <PioneerIdCard />

      {/* Tabs: My Listings, My Transactions, My Reviews */}
      <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-white/10 pb-4">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'listings', label: `My Listings (${myListings.length})` },
                { id: 'transactions', label: `My Transactions (${myTransactions.length})` },
                { id: 'reviews', label: `My Reviews (${SEED_REVIEWS.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`h-9 px-4 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? 'omni-gradient-bg text-white border-transparent'
                    : 'bg-slate-50 dark:bg-[#0f0f19] border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setActiveModule('merchant')}
            className="text-xs font-semibold text-[#22d3ee] hover:underline cursor-pointer"
          >
            Open Merchant Dashboard Pro
          </button>
        </div>

        {activeTab === 'listings' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {myListings.map((item) => (
              <div
                key={item.id}
                className="rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 overflow-hidden flex flex-col"
              >
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="h-36 w-full object-cover"
                  />
                ) : (
                  <div className="h-36 w-full omni-gradient-bg flex items-center justify-center text-white font-display font-bold text-sm">
                    {item.category}
                  </div>
                )}
                <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                      <span>{item.category}</span>
                      <span>Stock: {item.stock ?? 10}</span>
                    </div>
                    <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white mt-1">
                      {item.title}
                    </h3>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-white/10">
                    <span className="font-display text-base font-bold text-[#22d3ee] tabular-nums">
                      {item.price} Pi
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveModule('market')}
                      className="h-8 px-3 rounded-lg text-xs font-semibold bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-200 flex items-center gap-1.5 cursor-pointer"
                    >
                      <ShoppingBag className="h-3.5 w-3.5 text-[#a855f7]" />
                      View
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'transactions' && (
          <div className="space-y-3">
            {myTransactions.length === 0 ? (
              <p className="text-sm text-slate-500">No bank transactions recorded yet.</p>
            ) : (
              myTransactions.slice(0, 8).map((tx) => (
                <div
                  key={tx.id}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {tx.memo || tx.counterparty}
                    </p>
                    <p className="text-xs text-slate-500">
                      Counterparty: {tx.counterparty} · {new Date(tx.timestamp).toLocaleString()}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={`font-display text-sm font-bold tabular-nums ${
                        tx.type === 'received' ? 'text-emerald-500' : 'text-[#22d3ee]'
                      }`}
                    >
                      {tx.type === 'received' ? '+' : '-'}
                      {tx.amount.toFixed(2)} Pi
                    </p>
                    <p className="text-[11px] text-slate-500 uppercase">{tx.type}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'reviews' && (
          <div className="space-y-3">
            {SEED_REVIEWS.map((rev) => (
              <div
                key={rev.id}
                className="p-4 rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      {rev.reviewer}
                    </span>
                    <span className="text-xs text-slate-500">· {rev.city}</span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-400 tabular-nums">
                    <Star className="h-3.5 w-3.5 fill-amber-400" />
                    {rev.rating} / 5
                  </span>
                </div>
                <p className="text-xs font-medium text-[#22d3ee]">Item: {rev.item}</p>
                <p className="text-sm text-slate-600 dark:text-slate-300">{rev.comment}</p>
                <p className="text-[11px] text-slate-400">{rev.date}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {authOpen && <AuthModal onClose={() => setAuthOpen(false)} />}
    </div>
  )
}

export default Profile
