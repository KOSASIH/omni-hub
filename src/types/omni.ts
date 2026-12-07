export type NetworkId = 'mainnet' | 'testnet'

export type ModuleId =
  | 'dashboard'
  | 'explorer'
  | 'bank'
  | 'staking'
  | 'market'
  | 'disputes'
  | 'merchant'
  | 'lending'
  | 'pioneermap'
  | 'social'
  | 'quests'
  | 'globalchat'
  | 'ai'
  | 'node'
  | 'wallet'
  | 'payqr'
  | 'kyc'
  | 'profile'
  | 'devhub'
  | 'whitepaper'
  | 'settings'
  | 'about'

export interface NormalizedTransaction {
  id: string
  hash: string
  ledger: number
  createdAt: string
  sourceAccount: string
  receiverAccount: string
  senderLabel: string
  receiverLabel: string
  amount: string
  assetCode: string
  feeCharged: string
  memo: string
  memoType: string
  successful: boolean
  operationCount: number
  humanSentence: string
  horizonUrl: string
  isSimulated?: boolean
}

export interface NormalizedOperation {
  id: string
  type: string
  sourceAccount: string
  to?: string
  from?: string
  amount?: string
  assetCode?: string
  createdAt: string
  transactionHash: string
  successful: boolean
  humanSummary: string
}

export interface NormalizedLedger {
  id: string
  sequence: number
  hash: string
  closedAt: string
  successfulTransactionCount: number
  failedTransactionCount: number
  operationCount: number
  totalCoins: string
  feePool: string
  baseFeeInStroops: number
}

export interface AccountBalanceItem {
  assetType: string
  assetCode: string
  assetIssuer?: string
  balance: string
  limit?: string
}

export interface WalletRiskAssessment {
  address: string
  trustScore: number
  riskLevel: 'Trusted' | 'Caution' | 'High Risk'
  summary: string
  signals: string[]
  accountAgeDays: number
  txCountAnalyzed: number
}

export interface AccountDetailData {
  id: string
  sequence: string
  subentryCount: number
  homeDomain?: string
  lastModifiedLedger: number
  createdAt: string
  balances: AccountBalanceItem[]
  signers: Array<{ key: string; weight: number; type: string }>
  recentTransactions: NormalizedTransaction[]
  risk: WalletRiskAssessment
  horizonUrl: string
}

export interface ExplorerOverviewData {
  network: NetworkId
  source: 'horizon-live' | 'cache-fallback'
  latestLedger: NormalizedLedger | null
  transactions: NormalizedTransaction[]
  ledgers: NormalizedLedger[]
  operations: NormalizedOperation[]
  txPerHourSeries: Array<{ hour: string; transactions: number; operations: number }>
  newAccountsSeries: Array<{ day: string; accounts: number }>
  stats: {
    totalPioneers: string
    mainnetStatus: string
    txToday: number
    activeNodes: number
  }
}

export interface BankTransaction {
  id: string
  type: 'sent' | 'received' | 'invoice'
  counterparty: string
  counterpartyAddress: string
  amount: number
  memo: string
  timestamp: string
  status: 'Completed' | 'Pending'
}

export interface BankInvoice {
  id: string
  amount: number
  description: string
  paymentLink: string
  createdAt: string
  status: 'Open' | 'Paid'
}

export interface LockupPosition {
  id: string
  amount: number
  durationMonths: 3 | 6 | 12
  apy: number
  startedAt: string
  unlockAt: string
  progressPct: number
  estimatedReward: number
}

export interface BankState {
  username: string
  availableBalance: number
  lockedBalance: number
  testnetBalance: number
  transactions: BankTransaction[]
  invoices: BankInvoice[]
  lockups: LockupPosition[]
}

export type MarketCategory =
  | 'All'
  | 'Electronics'
  | 'Fashion'
  | 'Food'
  | 'Digital Services'
  | 'Gaming'

export interface MarketProduct {
  id: string
  title: string
  price: number
  category: Exclude<MarketCategory, 'All'>
  seller: string
  sellerAddress: string
  sellerTrustScore: number
  rating: number
  reviewCount: number
  location: string
  description: string
  imageUrl?: string
  visualVariant: 'photo' | 'vector'
  accentTone: 'violet' | 'cyan' | 'emerald' | 'amber'
  stock?: number
  createdAt: string
}

export type EscrowStage =
  | 'Escrow Funded'
  | 'Seller Shipped'
  | 'Buyer Confirmed'
  | 'Funds Released'
  | 'DISPUTED - Under Review'

export interface EscrowChatMessage {
  id: string
  sender: string
  role: 'buyer' | 'seller' | 'system'
  text: string
  imageUrl?: string
  timestamp: string
}

export interface EscrowOrder {
  id: string
  productId: string
  productTitle: string
  amount: number
  buyer: string
  seller: string
  stage: EscrowStage
  fundsFrozen?: boolean
  disputeId?: string
  disputeResolution?: 'Refund Buyer' | 'Release to Seller'
  createdAt: string
  updatedAt: string
  trackingCode: string
  messages: EscrowChatMessage[]
}

export interface DisputeEvidence {
  id: string
  submittedBy: string
  note: string
  imageUrl?: string
  timestamp: string
}

export interface DisputeCase {
  id: string
  orderId: string
  productTitle: string
  amount: number
  buyer: string
  seller: string
  reason: string
  status: 'DISPUTED - Under Review' | 'Resolved - Refunded Buyer' | 'Resolved - Released to Seller'
  fundsFrozen: boolean
  decision?: 'Refund Buyer' | 'Release to Seller'
  createdAt: string
  updatedAt: string
  evidence: DisputeEvidence[]
}

export interface MerchantState {
  seller: string
  salesTodayPi: number
  totalOrders: number
  rating: number
  withdrawableBalance: number
  dailySales7d: Array<{ day: string; salesPi: number; orders: number }>
  productEdits: Record<string, { price?: number; stock?: number }>
  deletedProductIds: string[]
}

export type LoanStatus = 'Open' | 'Active' | 'Repaid' | 'Overdue'

export interface LoanOffer {
  id: string
  borrower: string
  lender?: string
  amount: number
  interestPct: number
  durationDays: number
  collateral: string
  trustScore: number
  purpose: string
  status: LoanStatus
  escrowFrozen: boolean
  dueDate: string
  createdAt: string
}

export interface PioneerMerchantPin {
  id: string
  city: string
  country: string
  merchantName: string
  handle: string
  rating: number
  trustScore: number
  distanceKm: number
  joinedAt: string
  coordinates: { x: number; y: number }
  products: Array<{ title: string; price: number }>
}

export interface NodeValidator {
  rank: number
  name: string
  country: string
  region: 'Indonesia' | 'Global'
  city: string
  uptime: number
  validatedToday: number
  score: number
  status: 'Online' | 'Degraded' | 'Offline'
  latencyMs: number
  version: string
  coordinates: { x: number; y: number }
}

export interface UserSession {
  authenticated: boolean
  method: 'pioneer-sdk' | 'email'
  username: string
  email: string
  walletAddress: string
  verified: boolean
}

export interface AppSettings {
  language: 'en' | 'id'
  theme: 'dark' | 'light' | 'purple'
  fontSize: 'small' | 'medium' | 'large'
  notifications: {
    liveTransactions: boolean
    escrowAlerts: boolean
    nodeDowntime: boolean
    chat: boolean
    rewards: boolean
    priceAlert: boolean
  }
  security: {
    twoFactorEnabled: boolean
    biometricEnabled: boolean
    phone: string
    emergencyContact: string
  }
}

export interface UserProfile {
  displayName: string
  username: string
  bio: string
  location: string
  joined: string
  photoUrl: string
  idNumber: string
  level: string
  validUntil: string
  issuedIn: string
  emergencyContact: string
}

export type StakingDurationMonths = 1 | 6 | 12

export interface StakingPosition {
  id: string
  amount: number
  durationMonths: StakingDurationMonths
  apy: number
  startedAt: string
  unlockAt: string
  progressPct: number
  rewardsEarned: number
  locked: boolean
}

export interface StakingState {
  staker: string
  totalStaked: number
  primaryApy: number
  lockupMonths: number
  totalRewardsEarned: number
  positions: StakingPosition[]
}

export interface SocialComment {
  id: string
  author: string
  text: string
  timestamp: string
}

export interface SocialPost {
  id: string
  author: string
  handle: string
  authorRole: string
  location: string
  caption: string
  hashtags: string[]
  imageKey?: 'watch' | 'audio' | 'keyboard' | 'coffee' | 'nodekit' | 'jacket'
  imageUrl?: string
  productTag?: string
  pricePi?: number
  likes: number
  likedByMe: boolean
  comments: SocialComment[]
  createdAt: string
}

export interface QuestItem {
  id: string
  title: string
  description: string
  progress: number
  target: number
  rewardPi: number
  status: 'Done' | 'In Progress' | 'Claimed'
}

export interface RewardLeaderboardEntry {
  rank: number
  handle: string
  city: string
  questsCompleted: number
  totalRewardsPi: number
}

export interface RewardsState {
  streakDays: number
  streakRewardPi: number
  streakClaimedToday: boolean
  totalClaimedPi: number
  quests: QuestItem[]
  leaderboard: RewardLeaderboardEntry[]
}

export interface KycStep {
  step: number
  title: string
  status: 'DONE' | 'PENDING'
  detail: string
}

export interface KycSellerRecord {
  handle: string
  displayName: string
  status: 'VERIFIED' | 'PENDING'
  trustScore: number
  city: string
  dailyLimitPi: number
}

export interface KycState {
  handle: string
  status: 'VERIFIED' | 'PENDING'
  trustScore: number
  dailyLimitPi: number
  steps: KycStep[]
  sellers: KycSellerRecord[]
}

export type GlobalChatRoomId = 'global-trading' | 'indonesia' | 'philippines' | 'nigeria'
export type GlobalChatCategory = 'Trading' | 'Help' | 'Scam Alert'

export interface GlobalChatRoom {
  id: GlobalChatRoomId
  name: string
  onlineCount: number
}

export interface GlobalChatMessage {
  id: string
  roomId: GlobalChatRoomId
  sender: string
  badge: 'Verified' | 'Validator' | 'Merchant' | 'Moderator' | 'Pioneer'
  category: GlobalChatCategory
  text: string
  timestamp: string
}

export interface GlobalChatState {
  rooms: GlobalChatRoom[]
  messages: GlobalChatMessage[]
}

export interface PayQrPayment {
  id: string
  direction: 'paid' | 'received'
  counterparty: string
  amount: number
  memo: string
  escrowStatus: 'Escrow Protected' | 'Escrow Released'
  escrowCode: string
  timestamp: string
}

export interface PayQrState {
  receiveHandle: string
  requestedAmount: number
  qrPayload: string
  payments: PayQrPayment[]
}
