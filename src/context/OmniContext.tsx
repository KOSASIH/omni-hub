import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { MARKET_SEED_PRODUCTS } from '../data/marketSeed'
import { safeFetchJson } from '../lib/safeFetch'
import type {
  AppSettings,
  BankState,
  DisputeCase,
  EscrowOrder,
  ExplorerOverviewData,
  GlobalChatState,
  KycState,
  LoanOffer,
  MarketProduct,
  MerchantState,
  ModuleId,
  NetworkId,
  PayQrState,
  RewardsState,
  SocialPost,
  StakingState,
  UserProfile,
  UserSession,
} from '../types/omni'

export interface ToastItem {
  id: string
  tone: 'success' | 'error' | 'info'
  message: string
}

interface OmniContextValue {
  activeModule: ModuleId
  setActiveModule: (mod: ModuleId) => void
  network: NetworkId
  setNetwork: (net: NetworkId) => void
  overview: ExplorerOverviewData | null
  overviewLoading: boolean
  refreshOverview: () => Promise<void>
  selectedTxHash: string | null
  openTxInExplorer: (hash: string) => void
  selectedAccountId: string | null
  openAccountInExplorer: (address: string) => void
  bankState: BankState | null
  refreshBankState: () => Promise<void>
  setBankState: React.Dispatch<React.SetStateAction<BankState | null>>
  products: MarketProduct[]
  escrowOrders: EscrowOrder[]
  refreshMarketState: () => Promise<void>
  setEscrowOrders: React.Dispatch<React.SetStateAction<EscrowOrder[]>>
  addCustomProduct: (product: MarketProduct) => void
  disputes: DisputeCase[]
  setDisputes: React.Dispatch<React.SetStateAction<DisputeCase[]>>
  refreshDisputes: () => Promise<void>
  merchantState: MerchantState | null
  setMerchantState: React.Dispatch<React.SetStateAction<MerchantState | null>>
  refreshMerchantState: () => Promise<void>
  loans: LoanOffer[]
  setLoans: React.Dispatch<React.SetStateAction<LoanOffer[]>>
  refreshLoans: () => Promise<void>
  stakingState: StakingState | null
  setStakingState: React.Dispatch<React.SetStateAction<StakingState | null>>
  refreshStakingState: () => Promise<void>
  socialPosts: SocialPost[]
  setSocialPosts: React.Dispatch<React.SetStateAction<SocialPost[]>>
  socialFollowing: string[]
  setSocialFollowing: React.Dispatch<React.SetStateAction<string[]>>
  refreshSocialFeed: () => Promise<void>
  rewardsState: RewardsState | null
  setRewardsState: React.Dispatch<React.SetStateAction<RewardsState | null>>
  refreshRewardsState: () => Promise<void>
  kycState: KycState | null
  setKycState: React.Dispatch<React.SetStateAction<KycState | null>>
  refreshKycState: () => Promise<void>
  globalChatState: GlobalChatState | null
  setGlobalChatState: React.Dispatch<React.SetStateAction<GlobalChatState | null>>
  refreshGlobalChat: () => Promise<void>
  payQrState: PayQrState | null
  setPayQrState: React.Dispatch<React.SetStateAction<PayQrState | null>>
  refreshPayQrState: () => Promise<void>
  session: UserSession
  setSession: React.Dispatch<React.SetStateAction<UserSession>>
  userProfile: UserProfile
  updateUserProfile: (next: Partial<UserProfile>) => void
  settings: AppSettings
  updateSettings: (next: Partial<AppSettings>) => void
  toasts: ToastItem[]
  notify: (message: string, tone?: ToastItem['tone']) => void
  dismissToast: (id: string) => void
  wsConnected: boolean
  aiDrawerOpen: boolean
  setAiDrawerOpen: (open: boolean) => void
}

const OmniContext = createContext<OmniContextValue | null>(null)

const DEFAULT_SETTINGS: AppSettings = {
  language: 'en',
  theme: 'dark',
  fontSize: 'medium',
  notifications: {
    liveTransactions: true,
    escrowAlerts: true,
    nodeDowntime: true,
    chat: true,
    rewards: true,
    priceAlert: false,
  },
  security: {
    twoFactorEnabled: true,
    biometricEnabled: true,
    phone: '+62 812-8841-2019',
    emergencyContact: 'Rina Kosasih · +62 812-8841-2019',
  },
}

const DEFAULT_PROFILE: UserProfile = {
  displayName: 'Kosasih',
  username: '@kosasih',
  bio: 'Pioneer from Bandung, Indonesia | Top Seller | Verified',
  location: 'Bandung, ID',
  joined: 'March 2019',
  photoUrl: '',
  idNumber: 'OMNI-ID-8841-2019',
  level: 'DIAMOND PIONEER',
  validUntil: '2030',
  issuedIn: 'Bandung, Indonesia',
  emergencyContact: 'Rina Kosasih · +62 812-8841-2019',
}

export const OmniProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeModule, setActiveModule] = useState<ModuleId>('dashboard')
  const [network, setNetwork] = useState<NetworkId>('testnet')
  const [overview, setOverview] = useState<ExplorerOverviewData | null>(null)
  const [overviewLoading, setOverviewLoading] = useState(true)
  const [selectedTxHash, setSelectedTxHash] = useState<string | null>(null)
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null)
  const [bankState, setBankState] = useState<BankState | null>(null)
  const [customProducts, setCustomProducts] = useState<MarketProduct[]>([])
  const [escrowOrders, setEscrowOrders] = useState<EscrowOrder[]>([])
  const [disputes, setDisputes] = useState<DisputeCase[]>([])
  const [merchantState, setMerchantState] = useState<MerchantState | null>(null)
  const [loans, setLoans] = useState<LoanOffer[]>([])
  const [stakingState, setStakingState] = useState<StakingState | null>(null)
  const [socialPosts, setSocialPosts] = useState<SocialPost[]>([])
  const [socialFollowing, setSocialFollowing] = useState<string[]>([])
  const [rewardsState, setRewardsState] = useState<RewardsState | null>(null)
  const [kycState, setKycState] = useState<KycState | null>(null)
  const [globalChatState, setGlobalChatState] = useState<GlobalChatState | null>(null)
  const [payQrState, setPayQrState] = useState<PayQrState | null>(null)
  const [wsConnected, setWsConnected] = useState(false)
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false)
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const [session, setSession] = useState<UserSession>({
    authenticated: true,
    method: 'pioneer-sdk',
    username: '@kosasih',
    email: 'kosasih@omnihub.community',
    walletAddress: 'GCKOSASIH7XOMNIHUB88MAINNETVALIDATOR991A',
    verified: true,
  })
  const [userProfile, setUserProfile] = useState<UserProfile>(() => {
    try {
      const saved = localStorage.getItem('omni_hub_profile')
      if (saved) return { ...DEFAULT_PROFILE, ...JSON.parse(saved) }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_PROFILE
  })
  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const saved = localStorage.getItem('omni_hub_settings')
      if (saved) {
        const parsed = JSON.parse(saved)
        return {
          ...DEFAULT_SETTINGS,
          ...parsed,
          notifications: { ...DEFAULT_SETTINGS.notifications, ...(parsed.notifications || {}) },
          security: { ...DEFAULT_SETTINGS.security, ...(parsed.security || {}) },
        }
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_SETTINGS
  })

  const notify = useCallback((message: string, tone: ToastItem['tone'] = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    setToasts((prev) => [...prev.slice(-3), { id, tone, message }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 4000)
  }, [])

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const updateUserProfile = useCallback((next: Partial<UserProfile>) => {
    setUserProfile((prev) => {
      const merged = { ...prev, ...next }
      try {
        localStorage.setItem('omni_hub_profile', JSON.stringify(merged))
      } catch {
        // ignore
      }
      return merged
    })
  }, [])

  const updateSettings = useCallback((next: Partial<AppSettings>) => {
    setSettings((prev) => {
      const merged: AppSettings = {
        ...prev,
        ...next,
        notifications: {
          ...prev.notifications,
          ...(next.notifications || {}),
        },
        security: {
          ...prev.security,
          ...(next.security || {}),
        },
      }
      try {
        localStorage.setItem('omni_hub_settings', JSON.stringify(merged))
      } catch {
        // ignore
      }
      return merged
    })
  }, [])

  useEffect(() => {
    const root = document.documentElement
    root.classList.remove('dark', 'theme-purple', 'font-small', 'font-medium', 'font-large')
    if (settings.theme === 'dark') {
      root.classList.add('dark')
    } else if (settings.theme === 'purple') {
      root.classList.add('dark', 'theme-purple')
    }
    root.classList.add(`font-${settings.fontSize || 'medium'}`)
  }, [settings.theme, settings.fontSize])

  const refreshOverview = useCallback(async () => {
    try {
      const res = await safeFetchJson<ExplorerOverviewData>(
        `/api/horizon/overview?network=${network}`
      )
      if (res.ok && res.data) {
        setOverview(res.data)
      }
    } finally {
      setOverviewLoading(false)
    }
  }, [network])

  const refreshBankState = useCallback(async () => {
    const res = await safeFetchJson<BankState>('/api/bank/state')
    if (res.ok && res.data) {
      setBankState(res.data)
    }
  }, [])

  const refreshMarketState = useCallback(async () => {
    const res = await safeFetchJson<{
      customListings?: MarketProduct[]
      escrowOrders?: EscrowOrder[]
    }>('/api/market/state')
    if (res.ok && res.data) {
      setCustomProducts(res.data.customListings || [])
      setEscrowOrders(res.data.escrowOrders || [])
    }
  }, [])

  const refreshDisputes = useCallback(async () => {
    const res = await safeFetchJson<{ disputes?: DisputeCase[] }>('/api/disputes')
    if (res.ok && res.data) {
      setDisputes(res.data.disputes || [])
    }
  }, [])

  const refreshMerchantState = useCallback(async () => {
    const res = await safeFetchJson<MerchantState>('/api/merchant/state')
    if (res.ok && res.data) {
      setMerchantState(res.data)
    }
  }, [])

  const refreshLoans = useCallback(async () => {
    const res = await safeFetchJson<{ loans?: LoanOffer[] }>('/api/lending/state')
    if (res.ok && res.data) {
      setLoans(res.data.loans || [])
    }
  }, [])

  const refreshStakingState = useCallback(async () => {
    const res = await safeFetchJson<{ stakingState?: StakingState; bankState?: BankState }>(
      '/api/staking/state'
    )
    if (res.ok && res.data?.stakingState) {
      setStakingState(res.data.stakingState)
    }
  }, [])

  const refreshSocialFeed = useCallback(async () => {
    const res = await safeFetchJson<{ posts?: SocialPost[]; following?: string[] }>(
      '/api/social/feed'
    )
    if (res.ok && res.data) {
      setSocialPosts(res.data.posts || [])
      setSocialFollowing(res.data.following || [])
    }
  }, [])

  const refreshRewardsState = useCallback(async () => {
    const res = await safeFetchJson<RewardsState>('/api/rewards/state')
    if (res.ok && res.data) {
      setRewardsState(res.data)
    }
  }, [])

  const refreshKycState = useCallback(async () => {
    const res = await safeFetchJson<KycState>('/api/kyc/state')
    if (res.ok && res.data) {
      setKycState(res.data)
    }
  }, [])

  const refreshGlobalChat = useCallback(async () => {
    const res = await safeFetchJson<GlobalChatState>('/api/chat/state')
    if (res.ok && res.data) {
      setGlobalChatState(res.data)
    }
  }, [])

  const refreshPayQrState = useCallback(async () => {
    const res = await safeFetchJson<{ payQrState?: PayQrState }>('/api/payqr/state')
    if (res.ok && res.data?.payQrState) {
      setPayQrState(res.data.payQrState)
    }
  }, [])

  useEffect(() => {
    setOverviewLoading(true)
    refreshOverview()
    const timer = setInterval(refreshOverview, 10_000)
    return () => clearInterval(timer)
  }, [refreshOverview])

  useEffect(() => {
    refreshBankState()
    refreshMarketState()
    refreshDisputes()
    refreshMerchantState()
    refreshLoans()
    refreshStakingState()
    refreshSocialFeed()
    refreshRewardsState()
    refreshKycState()
    refreshGlobalChat()
    refreshPayQrState()
    safeFetchJson<UserSession>('/api/auth/session').then((res) => {
      if (res.ok && res.data) setSession(res.data)
    })
  }, [
    refreshBankState,
    refreshMarketState,
    refreshDisputes,
    refreshMerchantState,
    refreshLoans,
    refreshStakingState,
    refreshSocialFeed,
    refreshRewardsState,
    refreshKycState,
    refreshGlobalChat,
    refreshPayQrState,
  ])

  // WebSocket live feed subscription
  useEffect(() => {
    let ws: WebSocket | null = null
    try {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
      ws = new WebSocket(`${protocol}//${window.location.host}/ws`)
      ws.onopen = () => setWsConnected(true)
      ws.onclose = () => setWsConnected(false)
      ws.onerror = () => setWsConnected(false)
      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data)
          if (msg.type === 'horizon_tick' && Array.isArray(msg.transactions) && network === 'testnet') {
            setOverview((prev) =>
              prev
                ? {
                    ...prev,
                    transactions: msg.transactions.length ? msg.transactions : prev.transactions,
                    latestLedger: msg.latestLedger || prev.latestLedger,
                  }
                : prev
            )
          }
        } catch {
          // ignore malformed packets
        }
      }
    } catch {
      setWsConnected(false)
    }
    return () => {
      try {
        ws?.close()
      } catch {
        // ignore
      }
    }
  }, [network])

  const openTxInExplorer = useCallback((hash: string) => {
    setSelectedAccountId(null)
    setSelectedTxHash(hash)
    setActiveModule('explorer')
  }, [])

  const openAccountInExplorer = useCallback((address: string) => {
    setSelectedTxHash(null)
    setSelectedAccountId(address)
    setActiveModule('explorer')
  }, [])

  const addCustomProduct = useCallback((product: MarketProduct) => {
    setCustomProducts((prev) => [product, ...prev])
  }, [])

  const deletedIds = new Set(merchantState?.deletedProductIds || [])
  const edits = merchantState?.productEdits || {}
  const products = [...customProducts, ...MARKET_SEED_PRODUCTS]
    .filter((p) => !deletedIds.has(p.id))
    .map((p) => {
      const patch = edits[p.id]
      if (!patch) return { ...p, stock: p.stock ?? 10 }
      return {
        ...p,
        price: patch.price ?? p.price,
        stock: patch.stock ?? p.stock ?? 10,
      }
    })

  return (
    <OmniContext.Provider
      value={{
        activeModule,
        setActiveModule,
        network,
        setNetwork,
        overview,
        overviewLoading,
        refreshOverview,
        selectedTxHash,
        openTxInExplorer,
        selectedAccountId,
        openAccountInExplorer,
        bankState,
        refreshBankState,
        setBankState,
        products,
        escrowOrders,
        refreshMarketState,
        setEscrowOrders,
        addCustomProduct,
        disputes,
        setDisputes,
        refreshDisputes,
        merchantState,
        setMerchantState,
        refreshMerchantState,
        loans,
        setLoans,
        refreshLoans,
        stakingState,
        setStakingState,
        refreshStakingState,
        socialPosts,
        setSocialPosts,
        socialFollowing,
        setSocialFollowing,
        refreshSocialFeed,
        rewardsState,
        setRewardsState,
        refreshRewardsState,
        kycState,
        setKycState,
        refreshKycState,
        globalChatState,
        setGlobalChatState,
        refreshGlobalChat,
        payQrState,
        setPayQrState,
        refreshPayQrState,
        session,
        setSession,
        userProfile,
        updateUserProfile,
        settings,
        updateSettings,
        toasts,
        notify,
        dismissToast,
        wsConnected,
        aiDrawerOpen,
        setAiDrawerOpen,
      }}
    >
      {children}
    </OmniContext.Provider>
  )
}

export function useOmni() {
  const ctx = useContext(OmniContext)
  if (!ctx) throw new Error('useOmni must be used inside OmniProvider')
  return ctx
}
