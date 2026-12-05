import React, { useMemo, useState } from 'react'
import {
  Flame,
  Hash,
  Heart,
  Image as ImageIcon,
  MapPin,
  MessageCircle,
  Plus,
  Send,
  ShoppingBag,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react'
import watchImg from '../assets/images/market_electronics_watch_1796460258693.jpg'
import audioImg from '../assets/images/market_electronics_audio_1796460258606.jpg'
import keyboardImg from '../assets/images/market_gaming_keyboard_1796460260000.jpg'
import coffeeImg from '../assets/images/market_food_coffee_1796460259660.jpg'
import nodeKitImg from '../assets/images/market_digital_node_kit_1796460260977.jpg'
import jacketImg from '../assets/images/market_fashion_jacket_1796460259433.jpg'
import { useOmni } from '../context/OmniContext'
import { safeFetchJson } from '../lib/safeFetch'
import type { SocialPost } from '../types/omni'

const IMAGE_MAP: Record<NonNullable<SocialPost['imageKey']>, string> = {
  watch: watchImg,
  audio: audioImg,
  keyboard: keyboardImg,
  coffee: coffeeImg,
  nodekit: nodeKitImg,
  jacket: jacketImg,
}

const TRENDING_HASHTAGS = ['#PiCommerce', '#EscrowSafe', '#KosasihNode']

export const SocialFeed: React.FC = () => {
  const {
    socialPosts,
    setSocialPosts,
    socialFollowing,
    setSocialFollowing,
    setActiveModule,
    session,
    notify,
  } = useOmni()

  const [selectedTag, setSelectedTag] = useState<string>('All')
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({})
  const [openComments, setOpenComments] = useState<Record<string, boolean>>({
    'PST-101': true,
  })

  const [createOpen, setCreateOpen] = useState(false)
  const [caption, setCaption] = useState('')
  const [productTag, setProductTag] = useState('Chronos Titanium Sapphire Watch')
  const [pricePi, setPricePi] = useState('74')
  const [imageKey, setImageKey] = useState<NonNullable<SocialPost['imageKey']>>('watch')
  const [tagString, setTagString] = useState('#PiCommerce #EscrowSafe #KosasihNode')
  const [submitting, setSubmitting] = useState(false)

  const filteredPosts = useMemo(() => {
    if (selectedTag === 'All') return socialPosts
    return socialPosts.filter((p) =>
      p.hashtags.some((h) => h.toLowerCase() === selectedTag.toLowerCase())
    )
  }, [socialPosts, selectedTag])

  const handleToggleLike = async (postId: string) => {
    const res = await safeFetchJson<{ post: SocialPost; posts: SocialPost[] }>(
      `/api/social/posts/${postId}/like`,
      { method: 'POST' }
    )
    if (res.ok && res.data) {
      setSocialPosts(res.data.posts)
    }
  }

  const handleToggleFollow = async (handle: string) => {
    const res = await safeFetchJson<{ following: string[] }>('/api/social/follow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ handle }),
    })
    if (res.ok && res.data) {
      setSocialFollowing(res.data.following)
      const nowFollowing = res.data.following.includes(handle)
      notify(nowFollowing ? `Following ${handle}` : `Unfollowed ${handle}`, 'info')
    }
  }

  const handleAddComment = async (e: React.FormEvent, postId: string) => {
    e.preventDefault()
    const text = (commentInputs[postId] || '').trim()
    if (!text) return
    const res = await safeFetchJson<{ post: SocialPost; posts: SocialPost[] }>(
      `/api/social/posts/${postId}/comment`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      }
    )
    if (res.ok && res.data) {
      setSocialPosts(res.data.posts)
      setCommentInputs((prev) => ({ ...prev, [postId]: '' }))
      setOpenComments((prev) => ({ ...prev, [postId]: true }))
    }
  }

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!caption.trim()) return
    setSubmitting(true)
    try {
      const hashtags = tagString
        .split(/\s+/)
        .map((t) => t.trim())
        .filter(Boolean)
      const res = await safeFetchJson<{ post: SocialPost; posts: SocialPost[] }>(
        '/api/social/posts',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            caption,
            hashtags,
            imageKey,
            productTag,
            pricePi: Number(pricePi) || undefined,
          }),
        }
      )
      if (!res.ok || !res.data) {
        notify(res.error || 'Could not publish post.', 'error')
        return
      }
      setSocialPosts(res.data.posts)
      setCaption('')
      setCreateOpen(false)
      notify('Post published to OMNI Social Feed!')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#22d3ee]">
            Pioneer Merchant Showcase · Logged in as {session.username}
          </p>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            OMNI Social Feed
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Follow trusted merchants, discover escrow-backed product drops, and join Pioneer discussions.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="h-10 px-5 rounded-xl text-xs font-semibold text-white omni-gradient-bg flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
        >
          <Plus className="h-4 w-4" />
          <span>Create Post</span>
        </button>
      </section>

      {/* Main Feed + Trending Hashtags Sidebar */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Posts Column */}
        <div className="lg:col-span-2 space-y-5">
          {/* Interactive Hashtag Filter Bar */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedTag('All')}
              className={`h-8 px-3.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                selectedTag === 'All'
                  ? 'omni-gradient-bg text-white'
                  : 'bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
              }`}
            >
              All Posts
            </button>
            {TRENDING_HASHTAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag(tag)}
                className={`h-8 px-3.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  selectedTag === tag
                    ? 'omni-gradient-bg text-white'
                    : 'bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-[#22d3ee]/40'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>

          {filteredPosts.map((post) => {
            const isFollowing = socialFollowing.includes(post.handle)
            const photoSrc = post.imageKey ? IMAGE_MAP[post.imageKey] : post.imageUrl
            const showComments = Boolean(openComments[post.id])

            return (
              <article
                key={post.id}
                className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 overflow-hidden"
              >
                {/* Author Header */}
                <div className="p-5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-10 w-10 rounded-xl omni-gradient-bg text-white font-display font-bold text-sm flex items-center justify-center shrink-0">
                      {post.handle.replace('@', '').slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {post.author}
                        </p>
                        <span className="text-xs font-mono text-[#22d3ee]">{post.handle}</span>
                      </div>
                      <p className="text-xs text-slate-500 flex items-center gap-1.5">
                        <MapPin className="h-3 w-3" />
                        <span>{post.location}</span>
                        <span aria-hidden="true">·</span>
                        <span>{new Date(post.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleFollow(post.handle)}
                    className={`h-8 px-3.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      isFollowing
                        ? 'bg-slate-100 dark:bg-[#0f0f19] border border-[#22d3ee]/40 text-[#22d3ee]'
                        : 'omni-gradient-bg text-white'
                    }`}
                  >
                    {isFollowing ? (
                      <>
                        <UserCheck className="h-3.5 w-3.5" />
                        <span>Following</span>
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-3.5 w-3.5" />
                        <span>Follow</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Product Photo */}
                {photoSrc ? (
                  <div className="relative aspect-[16/10] w-full bg-slate-900 overflow-hidden">
                    <img
                      src={photoSrc}
                      alt={post.productTag || post.caption}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    {post.productTag && (
                      <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/85 via-black/45 to-transparent flex items-end justify-between gap-4">
                        <div className="text-white min-w-0">
                          <p className="text-xs font-medium text-[#22d3ee]">Featured Listing</p>
                          <p className="text-sm font-bold truncate">{post.productTag}</p>
                        </div>
                        {post.pricePi && (
                          <button
                            type="button"
                            onClick={() => setActiveModule('market')}
                            className="h-8 px-3 rounded-lg text-xs font-semibold text-white omni-gradient-bg flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <ShoppingBag className="h-3.5 w-3.5" />
                            <span className="tabular-nums">{post.pricePi.toFixed(2)} Pi</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="h-48 w-full bg-gradient-to-br from-[#a855f7]/20 to-[#22d3ee]/15 flex items-center justify-center">
                    <ImageIcon className="h-10 w-10 text-slate-400" />
                  </div>
                )}

                {/* Caption, Hashtags & Actions */}
                <div className="p-5 space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <button
                        type="button"
                        onClick={() => handleToggleLike(post.id)}
                        className={`flex items-center gap-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                          post.likedByMe
                            ? 'text-pink-500'
                            : 'text-slate-600 dark:text-slate-300 hover:text-pink-500'
                        }`}
                      >
                        <Heart className={`h-4 w-4 ${post.likedByMe ? 'fill-pink-500' : ''}`} />
                        <span className="tabular-nums">{post.likes} Likes</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setOpenComments((prev) => ({ ...prev, [post.id]: !prev[post.id] }))
                        }
                        className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#22d3ee] cursor-pointer"
                      >
                        <MessageCircle className="h-4 w-4" />
                        <span className="tabular-nums">{post.comments.length} Comments</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveModule('market')}
                      className="text-xs font-medium text-[#22d3ee] hover:underline cursor-pointer"
                    >
                      Buy with Escrow
                    </button>
                  </div>

                  <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                    <span className="font-semibold text-slate-900 dark:text-white mr-2">
                      {post.handle}
                    </span>
                    {post.caption}
                  </p>

                  <div className="flex flex-wrap gap-2 text-xs font-medium text-[#a855f7]">
                    {post.hashtags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setSelectedTag(tag)}
                        className="hover:underline cursor-pointer"
                      >
                        {tag}
                      </button>
                    ))}
                  </div>

                  {/* Comments Thread */}
                  {showComments && (
                    <div className="pt-3 border-t border-slate-200 dark:border-white/10 space-y-3">
                      {post.comments.map((cmt) => (
                        <div key={cmt.id} className="text-xs flex items-start justify-between gap-2">
                          <p className="text-slate-700 dark:text-slate-300">
                            <span className="font-semibold text-[#22d3ee] mr-1.5">
                              {cmt.author}
                            </span>
                            {cmt.text}
                          </p>
                          <span className="text-[11px] text-slate-500 shrink-0 tabular-nums">
                            {new Date(cmt.timestamp).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      ))}

                      <form
                        onSubmit={(e) => handleAddComment(e, post.id)}
                        className="flex items-center gap-2 pt-1"
                      >
                        <input
                          type="text"
                          value={commentInputs[post.id] || ''}
                          onChange={(e) =>
                            setCommentInputs((prev) => ({ ...prev, [post.id]: e.target.value }))
                          }
                          placeholder="Write a comment..."
                          className="flex-1 h-9 px-3 rounded-xl text-xs bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-[#a855f7]"
                        />
                        <button
                          type="submit"
                          className="h-9 px-3.5 rounded-xl text-xs font-semibold text-white omni-gradient-bg flex items-center gap-1.5 cursor-pointer"
                        >
                          <Send className="h-3.5 w-3.5" />
                          <span>Reply</span>
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              </article>
            )
          })}
        </div>

        {/* Trending Hashtags & Followed Merchants Sidebar */}
        <aside className="space-y-5">
          <div className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-5 space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#22d3ee]">
              <Flame className="h-4 w-4" />
              <span>Trending Hashtags</span>
            </div>

            <div className="space-y-2">
              {TRENDING_HASHTAGS.map((tag, index) => {
                const count = socialPosts.filter((p) =>
                  p.hashtags.some((h) => h.toLowerCase() === tag.toLowerCase())
                ).length
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setSelectedTag(tag)}
                    className={`w-full p-3 rounded-xl border text-left flex items-center justify-between cursor-pointer transition-colors ${
                      selectedTag === tag
                        ? 'bg-[#a855f7]/15 border-[#22d3ee]/50'
                        : 'bg-slate-50 dark:bg-[#0f0f19] border-slate-200 dark:border-white/10 hover:border-[#a855f7]/40'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Hash className="h-3.5 w-3.5 text-[#a855f7]" />
                      <span className="text-xs font-semibold text-slate-900 dark:text-white">
                        {tag.replace('#', '')}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-500 tabular-nums">
                      #{index + 1} · {count} posts
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-5 space-y-3">
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Verified Merchants to Follow
            </h3>
            <div className="space-y-2.5">
              {[
                { handle: '@kosasih', store: 'Bandung Node & Watch Studio' },
                { handle: '@budi', store: 'BudiPay Flagship Audio' },
                { handle: '@dewa', store: 'Dewa Gaming Peripherals' },
              ].map((merchant) => {
                const following = socialFollowing.includes(merchant.handle)
                return (
                  <div
                    key={merchant.handle}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-white">
                        {merchant.handle}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">{merchant.store}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleFollow(merchant.handle)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                        following
                          ? 'text-[#22d3ee] border border-[#22d3ee]/40'
                          : 'text-white omni-gradient-bg'
                      }`}
                    >
                      {following ? 'Following' : 'Follow'}
                    </button>
                  </div>
                )
              })}
            </div>
          </div>
        </aside>
      </section>

      {/* Create Post Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Create Social Post
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label="Close modal"
                className="p-2 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreatePost} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Product Photo Preset
                </label>
                <select
                  value={imageKey}
                  onChange={(e) =>
                    setImageKey(e.target.value as NonNullable<SocialPost['imageKey']>)
                  }
                  className="w-full h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-[#a855f7]"
                >
                  <option value="watch">Chronos Titanium Watch</option>
                  <option value="audio">Aether Studio ANC Headphones</option>
                  <option value="keyboard">Akura 65 CNC Mechanical Keyboard</option>
                  <option value="coffee">Gayo Pour-Over Coffee Kit</option>
                  <option value="nodekit">Nodus M1 Validator Mini-PC</option>
                  <option value="jacket">Nusantara Utility Jacket</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Product Tag
                  </label>
                  <input
                    type="text"
                    value={productTag}
                    onChange={(e) => setProductTag(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-[#a855f7]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Price (Pi)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={pricePi}
                    onChange={(e) => setPricePi(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white tabular-nums focus:outline-none focus:border-[#a855f7]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Caption
                </label>
                <textarea
                  rows={3}
                  required
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Share product restocks, node uptime updates, or escrow deals..."
                  className="w-full p-3 rounded-xl text-sm bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-[#a855f7]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Hashtags
                </label>
                <input
                  type="text"
                  value={tagString}
                  onChange={(e) => setTagString(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-[#a855f7]"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="h-10 px-4 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || !caption.trim()}
                  className="h-10 px-5 rounded-xl text-xs font-semibold text-white omni-gradient-bg disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Publishing...' : 'Publish Post'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
