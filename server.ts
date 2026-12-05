import express from 'express'
import http from 'http'
import path from 'path'
import { fileURLToPath } from 'url'
import { WebSocketServer, WebSocket } from 'ws'
import { createServer as createViteServer } from 'vite'
import {
  KNOWN_WALLET_DIRECTORY,
  getExplorerOverview,
  getHorizonAccountDetail,
  getHorizonPaginated,
  getHorizonTransactionDetail,
} from './server/horizon'
import { auditWalletWithAi, explainTransactionWithAi, runAiChat } from './server/gemini'
import type {
  BankState,
  DisputeCase,
  EscrowOrder,
  EscrowStage,
  GlobalChatCategory,
  GlobalChatRoomId,
  GlobalChatState,
  KycState,
  LoanOffer,
  MarketProduct,
  MerchantState,
  NetworkId,
  NodeValidator,
  PayQrState,
  RewardsState,
  SocialPost,
  StakingDurationMonths,
  StakingState,
  UserSession,
} from './src/types/omni'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const PORT = Number(process.env.PORT) || 3000

// In-memory state for Bank, Escrow, Marketplace additions, Nodes, and Session
const bankState: BankState = {
  username: '@kosasih',
  availableBalance: 1428.5,
  lockedBalance: 650.0,
  testnetBalance: 3840.25,
  transactions: [
    {
      id: 'bk-tx-101',
      type: 'sent',
      counterparty: '@budi',
      counterpartyAddress: 'GBUDIPAY88MARKETPLACEESCROWNODE772B',
      amount: 42.5,
      memo: 'Escrow order hardware keyboard',
      timestamp: new Date(Date.now() - 18 * 60_000).toISOString(),
      status: 'Completed',
    },
    {
      id: 'bk-tx-102',
      type: 'received',
      counterparty: '@siti',
      counterpartyAddress: 'GSITINUR99COFFEEARTISANMERCHANT441C',
      amount: 125.0,
      memo: 'UI audit consulting invoice #108',
      timestamp: new Date(Date.now() - 3 * 3_600_000).toISOString(),
      status: 'Completed',
    },
    {
      id: 'bk-tx-103',
      type: 'invoice',
      counterparty: '@alex',
      counterpartyAddress: 'GALEX11CLOUDNODEDEVOPS904F',
      amount: 88.0,
      memo: 'Node monitoring API subscription',
      timestamp: new Date(Date.now() - 9 * 3_600_000).toISOString(),
      status: 'Pending',
    },
    {
      id: 'bk-tx-104',
      type: 'sent',
      counterparty: '@mina',
      counterpartyAddress: 'GMINA33FASHIONCRAFTINDONESIA519E',
      amount: 19.75,
      memo: 'Coffee & artisan pastries',
      timestamp: new Date(Date.now() - 26 * 3_600_000).toISOString(),
      status: 'Completed',
    },
  ],
  invoices: [
    {
      id: 'INV-8842',
      amount: 88.0,
      description: 'Node telemetry API monthly license',
      paymentLink: 'https://omnihub.app/pay/INV-8842',
      createdAt: new Date(Date.now() - 9 * 3_600_000).toISOString(),
      status: 'Open',
    },
  ],
  lockups: [
    {
      id: 'LOCK-301',
      amount: 400,
      durationMonths: 12,
      apy: 14.2,
      startedAt: new Date(Date.now() - 140 * 86_400_000).toISOString(),
      unlockAt: new Date(Date.now() + 225 * 86_400_000).toISOString(),
      progressPct: 38,
      estimatedReward: 56.8,
    },
    {
      id: 'LOCK-302',
      amount: 250,
      durationMonths: 6,
      apy: 9.8,
      startedAt: new Date(Date.now() - 110 * 86_400_000).toISOString(),
      unlockAt: new Date(Date.now() + 72 * 86_400_000).toISOString(),
      progressPct: 60,
      estimatedReward: 12.25,
    },
  ],
}

const escrowOrders: EscrowOrder[] = [
  {
    id: 'ESC-9041',
    productId: 'prod-5',
    productTitle: 'Akura 65 CNC Mechanical Keyboard',
    amount: 42.5,
    buyer: '@kosasih',
    seller: '@dewa',
    stage: 'Seller Shipped',
    fundsFrozen: false,
    createdAt: new Date(Date.now() - 16 * 3_600_000).toISOString(),
    updatedAt: new Date(Date.now() - 4 * 3_600_000).toISOString(),
    trackingCode: 'JNE-OMNI-8829104',
    messages: [
      {
        id: 'msg-9041-1',
        sender: 'OMNI Escrow System',
        role: 'system',
        text: 'Escrow Funded — 42.50 Pi locked securely in OMNI Escrow Vault.',
        timestamp: new Date(Date.now() - 16 * 3_600_000).toISOString(),
      },
      {
        id: 'msg-9041-2',
        sender: '@dewa',
        role: 'seller',
        text: 'Thanks @kosasih! Packing your Akura 65 CNC Keyboard with extra linear switches now.',
        timestamp: new Date(Date.now() - 12 * 3_600_000).toISOString(),
      },
      {
        id: 'msg-9041-3',
        sender: 'OMNI Escrow System',
        role: 'system',
        text: 'Seller Shipped — Tracking code JNE-OMNI-8829104 attached.',
        timestamp: new Date(Date.now() - 4 * 3_600_000).toISOString(),
      },
    ],
  },
  {
    id: 'ESC-5285',
    productId: 'prod-2',
    productTitle: 'Chronos Titanium Sapphire Watch',
    amount: 74.0,
    buyer: '@budi',
    seller: '@kosasih',
    stage: 'Escrow Funded',
    fundsFrozen: false,
    createdAt: new Date(Date.now() - 7 * 3_600_000).toISOString(),
    updatedAt: new Date(Date.now() - 6 * 3_600_000).toISOString(),
    trackingCode: 'OMNI-TRK-528501',
    messages: [
      {
        id: 'msg-5285-1',
        sender: 'OMNI Escrow System',
        role: 'system',
        text: 'Escrow Funded — 74.00 Pi held in escrow for Chronos Titanium Sapphire Watch.',
        timestamp: new Date(Date.now() - 7 * 3_600_000).toISOString(),
      },
      {
        id: 'msg-5285-2',
        sender: '@budi',
        role: 'buyer',
        text: 'Hi @kosasih, could you confirm whether the brushed titanium strap tool is included?',
        timestamp: new Date(Date.now() - 6 * 3_600_000).toISOString(),
      },
    ],
  },
]

const customListings: MarketProduct[] = []

const disputes: DisputeCase[] = [
  {
    id: 'DSP-401',
    orderId: 'ESC-7712',
    productTitle: 'Pro Esports 8K Wireless Mouse',
    amount: 21.0,
    buyer: '@mina',
    seller: '@dewa',
    reason: 'Courier parcel arrived with crushed outer box; awaiting unboxing inspection confirmation.',
    status: 'DISPUTED - Under Review',
    fundsFrozen: true,
    createdAt: new Date(Date.now() - 10 * 3_600_000).toISOString(),
    updatedAt: new Date(Date.now() - 5 * 3_600_000).toISOString(),
    evidence: [
      {
        id: 'ev-401-1',
        submittedBy: '@mina',
        note: 'Parcel corner was dented upon delivery; requesting verification before releasing funds.',
        timestamp: new Date(Date.now() - 9 * 3_600_000).toISOString(),
      },
    ],
  },
]

const merchantState: MerchantState = {
  seller: '@kosasih',
  salesTodayPi: 186.4,
  totalOrders: 47,
  rating: 4.9,
  withdrawableBalance: 248.5,
  dailySales7d: [
    { day: 'Mon', salesPi: 112.0, orders: 5 },
    { day: 'Tue', salesPi: 148.5, orders: 7 },
    { day: 'Wed', salesPi: 96.0, orders: 4 },
    { day: 'Thu', salesPi: 215.0, orders: 9 },
    { day: 'Fri', salesPi: 174.2, orders: 8 },
    { day: 'Sat', salesPi: 242.8, orders: 11 },
    { day: 'Sun', salesPi: 186.4, orders: 8 },
  ],
  productEdits: {},
  deletedProductIds: [],
}

const loanOffers: LoanOffer[] = [
  {
    id: 'LND-3104',
    borrower: '@budi',
    amount: 120.0,
    interestPct: 6.5,
    durationDays: 30,
    collateral: '125% Locked Pi Vault (150 Pi)',
    trustScore: 95,
    purpose: 'Expand Jakarta warehouse inventory for Aether Studio ANC batch',
    status: 'Open',
    escrowFrozen: false,
    dueDate: new Date(Date.now() + 30 * 86_400_000).toISOString(),
    createdAt: new Date(Date.now() - 4 * 3_600_000).toISOString(),
  },
  {
    id: 'LND-3109',
    borrower: '@siti',
    amount: 65.0,
    interestPct: 5.2,
    durationDays: 14,
    collateral: 'Verified Merchant Invoice Receivables',
    trustScore: 96,
    purpose: 'Aceh Gayo coffee bean harvest pre-order roasting run',
    status: 'Open',
    escrowFrozen: false,
    dueDate: new Date(Date.now() + 14 * 86_400_000).toISOString(),
    createdAt: new Date(Date.now() - 2 * 3_600_000).toISOString(),
  },
  {
    id: 'LND-3115',
    borrower: '@dewa',
    amount: 210.0,
    interestPct: 8.0,
    durationDays: 60,
    collateral: '130% Locked Pi Vault (273 Pi)',
    trustScore: 94,
    purpose: 'Custom anodized aluminum CNC keycap & keyboard shipment',
    status: 'Open',
    escrowFrozen: false,
    dueDate: new Date(Date.now() + 60 * 86_400_000).toISOString(),
    createdAt: new Date(Date.now() - 1 * 3_600_000).toISOString(),
  },
  {
    id: 'LND-3088',
    borrower: '@mina',
    lender: '@kosasih',
    amount: 85.0,
    interestPct: 6.0,
    durationDays: 30,
    collateral: '120% Locked Pi Vault (102 Pi)',
    trustScore: 93,
    purpose: 'Nusantara Tech-Weave Jacket seasonal fabric restock',
    status: 'Active',
    escrowFrozen: true,
    dueDate: new Date(Date.now() + 18 * 86_400_000).toISOString(),
    createdAt: new Date(Date.now() - 12 * 86_400_000).toISOString(),
  },
  {
    id: 'LND-3042',
    borrower: '@alex',
    lender: '@kosasih',
    amount: 150.0,
    interestPct: 7.0,
    durationDays: 30,
    collateral: 'Node Validator Bond (#184)',
    trustScore: 97,
    purpose: 'Singapore RPC NVMe cluster hardware upgrade',
    status: 'Repaid',
    escrowFrozen: false,
    dueDate: new Date(Date.now() - 5 * 86_400_000).toISOString(),
    createdAt: new Date(Date.now() - 35 * 86_400_000).toISOString(),
  },
  {
    id: 'LND-3019',
    borrower: '@reno_dev',
    lender: '@kosasih',
    amount: 40.0,
    interestPct: 9.0,
    durationDays: 14,
    collateral: '115% Locked Pi Vault (46 Pi)',
    trustScore: 78,
    purpose: 'Short-term liquidity bridge for testnet tooling',
    status: 'Overdue',
    escrowFrozen: true,
    dueDate: new Date(Date.now() - 2 * 86_400_000).toISOString(),
    createdAt: new Date(Date.now() - 16 * 86_400_000).toISOString(),
  },
]

const stakingState: StakingState = {
  staker: '@kosasih',
  totalStaked: 650.0,
  primaryApy: 14.2,
  lockupMonths: 12,
  totalRewardsEarned: 27.01,
  positions: [
    {
      id: 'STK-401',
      amount: 400.0,
      durationMonths: 12,
      apy: 14.2,
      startedAt: new Date(Date.now() - 140 * 86_400_000).toISOString(),
      unlockAt: new Date(Date.now() + 225 * 86_400_000).toISOString(),
      progressPct: 38,
      rewardsEarned: 21.58,
      locked: true,
    },
    {
      id: 'STK-402',
      amount: 150.0,
      durationMonths: 6,
      apy: 9.8,
      startedAt: new Date(Date.now() - 122 * 86_400_000).toISOString(),
      unlockAt: new Date(Date.now() + 58 * 86_400_000).toISOString(),
      progressPct: 68,
      rewardsEarned: 5.01,
      locked: true,
    },
    {
      id: 'STK-403',
      amount: 100.0,
      durationMonths: 1,
      apy: 5.0,
      startedAt: new Date(Date.now() - 32 * 86_400_000).toISOString(),
      unlockAt: new Date(Date.now() - 2 * 86_400_000).toISOString(),
      progressPct: 100,
      rewardsEarned: 0.42,
      locked: false,
    },
  ],
}

const socialFollowing = new Set<string>(['@budi', '@dewa'])

const socialPosts: SocialPost[] = [
  {
    id: 'PST-101',
    author: 'Kosasih Node & Tech Studio',
    handle: '@kosasih',
    authorRole: 'Validator & Verified Merchant',
    location: 'Bandung, Indonesia',
    caption:
      'Fresh batch of Chronos Titanium Sapphire Watches inspected and ready for instant 4-step Escrow shipping across ASEAN. Validator #184 running at 99.64% uptime!',
    hashtags: ['#PiCommerce', '#EscrowSafe', '#KosasihNode'],
    imageKey: 'watch',
    productTag: 'Chronos Titanium Sapphire Watch',
    pricePi: 74.0,
    likes: 48,
    likedByMe: false,
    comments: [
      {
        id: 'cmt-1',
        author: '@budi',
        text: 'Order ESC-5285 funded! Excited for the titanium strap kit.',
        timestamp: new Date(Date.now() - 45 * 60_000).toISOString(),
      },
      {
        id: 'cmt-2',
        author: '@siti',
        text: 'Cleanest watch build on OMNI Market right now.',
        timestamp: new Date(Date.now() - 18 * 60_000).toISOString(),
      },
    ],
    createdAt: new Date(Date.now() - 2 * 3_600_000).toISOString(),
  },
  {
    id: 'PST-102',
    author: 'BudiPay Flagship Audio',
    handle: '@budi',
    authorRole: 'Escrow Merchant Hub',
    location: 'Jakarta Selatan, Indonesia',
    caption:
      'Restocked 14 units of Aether Studio ANC Wireless Headphones! Every shipment goes through OMNI Escrow Vault so buyers never worry about delivery safety.',
    hashtags: ['#PiCommerce', '#EscrowSafe'],
    imageKey: 'audio',
    productTag: 'Aether Studio ANC Wireless Headphones',
    pricePi: 38.5,
    likes: 34,
    likedByMe: true,
    comments: [
      {
        id: 'cmt-3',
        author: '@alex',
        text: 'Audio DAC over USB-C sounds crisp during late night node maintenance.',
        timestamp: new Date(Date.now() - 90 * 60_000).toISOString(),
      },
    ],
    createdAt: new Date(Date.now() - 5 * 3_600_000).toISOString(),
  },
  {
    id: 'PST-103',
    author: 'Dewa Gaming Peripherals',
    handle: '@dewa',
    authorRole: 'Custom Hardware Studio',
    location: 'Surabaya, Indonesia',
    caption:
      'Hand-lubing switches for today’s Akura 65 CNC Mechanical Keyboard orders under 50 Pi. Drop a comment with your preferred keycap colorway!',
    hashtags: ['#PiCommerce', '#EscrowSafe'],
    imageKey: 'keyboard',
    productTag: 'Akura 65 CNC Mechanical Keyboard',
    pricePi: 42.5,
    likes: 61,
    likedByMe: false,
    comments: [
      {
        id: 'cmt-4',
        author: '@kosasih',
        text: 'Tracking JNE-OMNI-8829104 already moving smoothly!',
        timestamp: new Date(Date.now() - 3 * 3_600_000).toISOString(),
      },
    ],
    createdAt: new Date(Date.now() - 9 * 3_600_000).toISOString(),
  },
]

const rewardsState: RewardsState = {
  streakDays: 7,
  streakRewardPi: 0.5,
  streakClaimedToday: false,
  totalClaimedPi: 12.5,
  quests: [
    {
      id: 'QST-1',
      title: 'Complete First Escrow',
      description: 'Fund or settle your first protected order inside OMNI Market.',
      progress: 1,
      target: 1,
      rewardPi: 2.0,
      status: 'Done',
    },
    {
      id: 'QST-2',
      title: 'Invite 3 Friends',
      description: 'Share your Pioneer referral pass with fellow ecosystem builders.',
      progress: 1,
      target: 3,
      rewardPi: 3.5,
      status: 'In Progress',
    },
    {
      id: 'QST-3',
      title: 'Become Top Seller',
      description: 'Maintain a 4.9+ merchant rating across fulfilled escrow orders.',
      progress: 1,
      target: 1,
      rewardPi: 5.0,
      status: 'Done',
    },
    {
      id: 'QST-4',
      title: 'Stake 100 Pi',
      description: 'Lock at least 100 Pi inside OMNI Staking Vault to support ecosystem yield.',
      progress: 0,
      target: 100,
      rewardPi: 4.0,
      status: 'In Progress',
    },
  ],
  leaderboard: [
    { rank: 1, handle: '@dewa', city: 'Surabaya', questsCompleted: 14, totalRewardsPi: 28.5 },
    { rank: 2, handle: '@budi', city: 'Jakarta', questsCompleted: 12, totalRewardsPi: 24.0 },
    { rank: 3, handle: '@kosasih', city: 'Bandung', questsCompleted: 9, totalRewardsPi: 12.5 },
    { rank: 4, handle: '@siti', city: 'Aceh', questsCompleted: 8, totalRewardsPi: 11.0 },
    { rank: 5, handle: '@alex', city: 'Singapore', questsCompleted: 7, totalRewardsPi: 9.5 },
  ],
}

const kycState: KycState = {
  handle: '@kosasih',
  status: 'VERIFIED',
  trustScore: 98,
  dailyLimitPi: 5000,
  steps: [
    {
      step: 1,
      title: 'ID Card Uploaded',
      status: 'DONE',
      detail: 'Indonesian e-KTP identity document cryptographically attested.',
    },
    {
      step: 2,
      title: 'Face Verification',
      status: 'DONE',
      detail: '3D liveness selfie match confirmed with zero duplicate identity flags.',
    },
    {
      step: 3,
      title: 'Pi Wallet Linked',
      status: 'DONE',
      detail: 'Public address GCKOSASIH...991A bound to Mainnet verified badge.',
    },
  ],
  sellers: [
    {
      handle: '@budi',
      displayName: 'BudiPay Escrow Hub',
      status: 'VERIFIED',
      trustScore: 95,
      city: 'Jakarta, Indonesia',
      dailyLimitPi: 5000,
    },
    {
      handle: '@dewa',
      displayName: 'Dewa Gaming Studio',
      status: 'VERIFIED',
      trustScore: 94,
      city: 'Surabaya, Indonesia',
      dailyLimitPi: 5000,
    },
    {
      handle: '@sari',
      displayName: 'Sari Nusantara Craft',
      status: 'PENDING',
      trustScore: 72,
      city: 'Semarang, Indonesia',
      dailyLimitPi: 500,
    },
  ],
}

const globalChatState: GlobalChatState = {
  rooms: [
    { id: 'global-trading', name: '#Global-Trading', onlineCount: 12482 },
    { id: 'indonesia', name: '#Indonesia', onlineCount: 3241 },
    { id: 'philippines', name: '#Philippines', onlineCount: 2108 },
    { id: 'nigeria', name: '#Nigeria', onlineCount: 1876 },
  ],
  messages: [
    {
      id: 'gc-1',
      roomId: 'global-trading',
      sender: '@budi',
      badge: 'Verified',
      category: 'Trading',
      text: 'Shipping 14 units of Aether Studio ANC Headphones via OMNI Escrow today. DM for bulk merchant quotes!',
      timestamp: new Date(Date.now() - 25 * 60_000).toISOString(),
    },
    {
      id: 'gc-2',
      roomId: 'global-trading',
      sender: '@alex',
      badge: 'Validator',
      category: 'Scam Alert',
      text: 'Reminder: Never type your 24-word passphrase into any external airdrop website. Verify Trust Scores in OMNI Explorer first.',
      timestamp: new Date(Date.now() - 14 * 60_000).toISOString(),
    },
    {
      id: 'gc-3',
      roomId: 'global-trading',
      sender: '@dewa',
      badge: 'Merchant',
      category: 'Help',
      text: 'New buyers asking how Escrow works: funds stay locked safely in vault until you confirm parcel delivery.',
      timestamp: new Date(Date.now() - 6 * 60_000).toISOString(),
    },
    {
      id: 'gc-4',
      roomId: 'indonesia',
      sender: '@kosasih',
      badge: 'Validator',
      category: 'Trading',
      text: 'Bandung & Jakarta Pioneer hub online. Chronos Titanium Watch restocked in OMNI Market!',
      timestamp: new Date(Date.now() - 19 * 60_000).toISOString(),
    },
    {
      id: 'gc-5',
      roomId: 'indonesia',
      sender: '@siti',
      badge: 'Verified',
      category: 'Help',
      text: 'Yang mau bayar kopi Gayo lewat OMNI Pay QR sekarang sudah otomatis dilindungi Escrow.',
      timestamp: new Date(Date.now() - 8 * 60_000).toISOString(),
    },
    {
      id: 'gc-6',
      roomId: 'philippines',
      sender: '@marco_mnl',
      badge: 'Merchant',
      category: 'Trading',
      text: 'Manila hub dispatch ready! Custom mechanical keycaps and mesh routers available in Pioneer Map.',
      timestamp: new Date(Date.now() - 15 * 60_000).toISOString(),
    },
    {
      id: 'gc-7',
      roomId: 'philippines',
      sender: '@elena_ph',
      badge: 'Pioneer',
      category: 'Scam Alert',
      text: 'Watch out for fake Telegram mods asking for KYC fee transfers—official KYC in OMNI HUB is completely free.',
      timestamp: new Date(Date.now() - 5 * 60_000).toISOString(),
    },
    {
      id: 'gc-8',
      roomId: 'nigeria',
      sender: '@ade_lagos',
      badge: 'Merchant',
      category: 'Trading',
      text: 'Lagos Commerce Guild just listed 30,000mAh Solar Powerbanks for node operators at 34.00 Pi.',
      timestamp: new Date(Date.now() - 11 * 60_000).toISOString(),
    },
    {
      id: 'gc-9',
      roomId: 'nigeria',
      sender: '@chidi_pi',
      badge: 'Moderator',
      category: 'Help',
      text: 'If your order has a delivery mismatch, click Open Dispute in Escrow Detail to freeze funds right away.',
      timestamp: new Date(Date.now() - 3 * 60_000).toISOString(),
    },
  ],
}

const payQrState: PayQrState = {
  receiveHandle: '@kosasih',
  requestedAmount: 25.0,
  qrPayload: 'omni://pay/@kosasih?amount=25.00&escrow=true&ref=QR-8841',
  payments: [
    {
      id: 'QR-9102',
      direction: 'paid',
      counterparty: 'Warung Bu Tini',
      amount: 12.5,
      memo: 'QR Merchant Checkout (Escrow Protected)',
      escrowStatus: 'Escrow Protected',
      escrowCode: 'ESC-QR-9102',
      timestamp: new Date(Date.now() - 42 * 60_000).toISOString(),
    },
    {
      id: 'QR-9088',
      direction: 'received',
      counterparty: '@dewa',
      amount: 42.5,
      memo: 'QR Payment Received (Escrow Protected)',
      escrowStatus: 'Escrow Released',
      escrowCode: 'ESC-QR-9088',
      timestamp: new Date(Date.now() - 4 * 3_600_000).toISOString(),
    },
  ],
}

const nodeValidators: NodeValidator[] = [
  { rank: 1, name: 'Garuda Supernode ID-01', country: 'Indonesia', region: 'Indonesia', city: 'Jakarta', uptime: 99.98, validatedToday: 18420, score: 99.4, status: 'Online', latencyMs: 14, version: '20.4.1', coordinates: { x: 77, y: 58 } },
  { rank: 2, name: 'Nusantara Core Mesh', country: 'Indonesia', region: 'Indonesia', city: 'Surabaya', uptime: 99.94, validatedToday: 17910, score: 98.8, status: 'Online', latencyMs: 18, version: '20.4.1', coordinates: { x: 79, y: 60 } },
  { rank: 3, name: 'Helvetia Quorum Vault', country: 'Switzerland', region: 'Global', city: 'Zurich', uptime: 99.97, validatedToday: 18105, score: 98.7, status: 'Online', latencyMs: 22, version: '20.4.1', coordinates: { x: 51, y: 29 } },
  { rank: 4, name: 'Bandung Edge Validator', country: 'Indonesia', region: 'Indonesia', city: 'Bandung', uptime: 99.89, validatedToday: 16840, score: 97.9, status: 'Online', latencyMs: 16, version: '20.4.0', coordinates: { x: 76, y: 59 } },
  { rank: 5, name: 'SGX Horizon Relay', country: 'Singapore', region: 'Global', city: 'Singapore', uptime: 99.95, validatedToday: 17590, score: 97.6, status: 'Online', latencyMs: 11, version: '20.4.1', coordinates: { x: 75, y: 54 } },
  { rank: 6, name: 'Tokyo Pacific Consensus', country: 'Japan', region: 'Global', city: 'Tokyo', uptime: 99.91, validatedToday: 17120, score: 97.2, status: 'Online', latencyMs: 28, version: '20.4.1', coordinates: { x: 86, y: 36 } },
  { rank: 7, name: 'Bali Green Node', country: 'Indonesia', region: 'Indonesia', city: 'Denpasar', uptime: 99.84, validatedToday: 15990, score: 96.5, status: 'Online', latencyMs: 21, version: '20.4.0', coordinates: { x: 80, y: 61 } },
  { rank: 8, name: 'Frankfurt Mainnet Hub', country: 'Germany', region: 'Global', city: 'Frankfurt', uptime: 99.9, validatedToday: 16800, score: 96.4, status: 'Online', latencyMs: 26, version: '20.4.1', coordinates: { x: 52, y: 27 } },
  { rank: 9, name: 'Medan Pioneer Relay', country: 'Indonesia', region: 'Indonesia', city: 'Medan', uptime: 99.78, validatedToday: 15120, score: 95.8, status: 'Online', latencyMs: 24, version: '20.3.9', coordinates: { x: 73, y: 53 } },
  { rank: 10, name: 'Virginia East Quorum', country: 'United States', region: 'Global', city: 'Ashburn', uptime: 99.88, validatedToday: 16450, score: 95.6, status: 'Online', latencyMs: 31, version: '20.4.1', coordinates: { x: 27, y: 35 } },
  { rank: 11, name: 'Yogyakarta Tech Guild', country: 'Indonesia', region: 'Indonesia', city: 'Yogyakarta', uptime: 99.72, validatedToday: 14790, score: 95.1, status: 'Online', latencyMs: 19, version: '20.4.0', coordinates: { x: 78, y: 60 } },
  { rank: 12, name: 'Seoul Han River Node', country: 'South Korea', region: 'Global', city: 'Seoul', uptime: 99.82, validatedToday: 15810, score: 94.9, status: 'Online', latencyMs: 29, version: '20.4.1', coordinates: { x: 83, y: 36 } },
  { rank: 13, name: 'Makassar Maritime Mesh', country: 'Indonesia', region: 'Indonesia', city: 'Makassar', uptime: 99.65, validatedToday: 14120, score: 94.3, status: 'Online', latencyMs: 27, version: '20.3.9', coordinates: { x: 81, y: 58 } },
  { rank: 14, name: 'London Thames Archive', country: 'United Kingdom', region: 'Global', city: 'London', uptime: 99.79, validatedToday: 15210, score: 94.1, status: 'Online', latencyMs: 25, version: '20.4.1', coordinates: { x: 47, y: 26 } },
  { rank: 15, name: 'Semarang Harbor Validator', country: 'Indonesia', region: 'Indonesia', city: 'Semarang', uptime: 99.58, validatedToday: 13780, score: 93.6, status: 'Online', latencyMs: 20, version: '20.3.9', coordinates: { x: 77, y: 59 } },
  { rank: 16, name: 'Sydney Harbour Quorum', country: 'Australia', region: 'Global', city: 'Sydney', uptime: 99.74, validatedToday: 14560, score: 93.4, status: 'Online', latencyMs: 36, version: '20.4.0', coordinates: { x: 88, y: 74 } },
  { rank: 17, name: 'Batam Cross-Strait Node', country: 'Indonesia', region: 'Indonesia', city: 'Batam', uptime: 99.61, validatedToday: 13910, score: 92.9, status: 'Online', latencyMs: 13, version: '20.4.0', coordinates: { x: 75, y: 55 } },
  { rank: 18, name: 'Sao Paulo Southern Ring', country: 'Brazil', region: 'Global', city: 'Sao Paulo', uptime: 99.42, validatedToday: 12950, score: 92.2, status: 'Degraded', latencyMs: 54, version: '20.3.8', coordinates: { x: 35, y: 69 } },
  { rank: 19, name: 'Balikpapan Borneo Hub', country: 'Indonesia', region: 'Indonesia', city: 'Balikpapan', uptime: 99.51, validatedToday: 13200, score: 91.8, status: 'Online', latencyMs: 25, version: '20.3.9', coordinates: { x: 80, y: 56 } },
  { rank: 20, name: 'Toronto North Ledger', country: 'Canada', region: 'Global', city: 'Toronto', uptime: 99.48, validatedToday: 13080, score: 91.5, status: 'Online', latencyMs: 33, version: '20.4.0', coordinates: { x: 26, y: 31 } },
]

let currentSession: UserSession = {
  authenticated: true,
  method: 'pioneer-sdk',
  username: '@kosasih',
  email: 'kosasih@omnihub.community',
  walletAddress: 'GCKOSASIH7XOMNIHUB88MAINNETVALIDATOR991A',
  verified: true,
}

async function startServer() {
  const app = express()
  const server = http.createServer(app)
  const wss = new WebSocketServer({ server, path: '/ws' })

  app.use(express.json({ limit: '5mb' }))

  // Healthcheck
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'OMNI HUB', timestamp: new Date().toISOString() })
  })

  // Horizon API Routes
  app.get('/api/horizon/overview', async (req, res) => {
    const network: NetworkId = req.query.network === 'mainnet' ? 'mainnet' : 'testnet'
    const data = await getExplorerOverview(network)
    res.json(data)
  })

  app.get('/api/horizon/list/:resource', async (req, res) => {
    const network: NetworkId = req.query.network === 'mainnet' ? 'mainnet' : 'testnet'
    const resource = req.params.resource as 'transactions' | 'ledgers' | 'operations'
    if (!['transactions', 'ledgers', 'operations'].includes(resource)) {
      return res.status(400).json({ error: 'Invalid resource' })
    }
    try {
      const cursor = typeof req.query.cursor === 'string' ? req.query.cursor : ''
      const limit = Math.min(30, Math.max(5, Number(req.query.limit) || 15))
      const data = await getHorizonPaginated(resource, network, cursor, limit)
      return res.json(data)
    } catch (err: any) {
      return res.status(502).json({ error: err?.message || 'Horizon query failed' })
    }
  })

  app.get('/api/horizon/tx/:hash', async (req, res) => {
    const network: NetworkId = req.query.network === 'mainnet' ? 'mainnet' : 'testnet'
    try {
      const data = await getHorizonTransactionDetail(req.params.hash, network)
      return res.json(data)
    } catch (err: any) {
      return res.status(404).json({ error: err?.message || 'Transaction not found' })
    }
  })

  app.get('/api/horizon/account/:id', async (req, res) => {
    const network: NetworkId = req.query.network === 'mainnet' ? 'mainnet' : 'testnet'
    try {
      const data = await getHorizonAccountDetail(req.params.id, network)
      return res.json(data)
    } catch (err: any) {
      return res.status(404).json({ error: err?.message || 'Account not found' })
    }
  })

  app.get('/api/horizon/search', async (req, res) => {
    const rawQ = typeof req.query.q === 'string' ? req.query.q.trim() : ''
    if (!rawQ) return res.status(400).json({ error: 'Empty search query' })

    // Username resolution
    if (rawQ.startsWith('@')) {
      const found = Object.entries(KNOWN_WALLET_DIRECTORY).find(
        ([, handle]) => handle.toLowerCase() === rawQ.toLowerCase()
      )
      if (found) {
        return res.json({ kind: 'account', value: found[0], handle: found[1] })
      }
      return res.status(404).json({ error: `Username ${rawQ} not found in directory` })
    }
    if (/^[0-9a-f]{64}$/i.test(rawQ)) {
      return res.json({ kind: 'tx', value: rawQ })
    }
    if (/^G[A-Z2-7]{20,60}$/i.test(rawQ)) {
      return res.json({ kind: 'account', value: rawQ.toUpperCase() })
    }
    return res.status(400).json({
      error: 'Enter a valid G... wallet address, 64-char transaction hash, or @username.',
    })
  })

  // Gemini AI Routes (Server-Side Only with Offline Smart Fallback)
  app.get('/api/ai/status', (_req, res) => {
    res.json({ liveAvailable: Boolean(process.env.GEMINI_API_KEY) })
  })

  app.post('/api/ai/chat', async (req, res) => {
    const { message, history } = req.body || {}
    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Message is required.' })
    }
    try {
      const result = await runAiChat(message, Array.isArray(history) ? history : [])
      return res.json({ ...result, mode: 'live' })
    } catch {
      return res.json({
        mode: 'offline',
        reply: '',
      })
    }
  })

  app.post('/api/ai/explain-tx', async (req, res) => {
    const { hash, network = 'testnet' } = req.body || {}
    if (!hash || typeof hash !== 'string') {
      return res.status(400).json({ error: 'Transaction hash is required.' })
    }
    const net: NetworkId = network === 'mainnet' ? 'mainnet' : 'testnet'
    let txDetail: Awaited<ReturnType<typeof getHorizonTransactionDetail>> | null = null
    try {
      txDetail = await getHorizonTransactionDetail(hash.trim(), net)
    } catch {
      txDetail = null
    }

    if (txDetail) {
      try {
        const result = await explainTransactionWithAi(txDetail.transaction)
        return res.json({ ...result, transaction: txDetail.transaction, mode: 'live' })
      } catch {
        const tx = txDetail.transaction
        return res.json({
          mode: 'offline',
          transaction: tx,
          explanation: `${tx.senderLabel} sent ${tx.amount} ${tx.assetCode} to ${tx.receiverLabel} for "${tx.memo || 'ecosystem payment'}".\n\n• Network & Status: ${net === 'mainnet' ? 'Mainnet' : 'Testnet'} · ${tx.successful ? 'Confirmed (Success)' : 'Failed'}\n• Ledger & Fee: Ledger #${tx.ledger.toLocaleString()} · ${tx.feeCharged} stroops`,
        })
      }
    }

    return res.json({
      mode: 'offline',
      explanation: '',
    })
  })

  app.post('/api/ai/check-wallet', async (req, res) => {
    const { address, network = 'testnet' } = req.body || {}
    if (!address || typeof address !== 'string') {
      return res.status(400).json({ error: 'Wallet address is required.' })
    }
    const net: NetworkId = network === 'mainnet' ? 'mainnet' : 'testnet'
    try {
      const account = await getHorizonAccountDetail(address.trim(), net)
      try {
        const aiVerdict = await auditWalletWithAi({
          id: account.id,
          balances: account.balances,
          createdAt: account.createdAt,
          recentTransactions: account.recentTransactions.slice(0, 10),
          heuristicSignals: account.risk.signals,
        })
        return res.json({
          address: account.id,
          ...aiVerdict,
          accountAgeDays: account.risk.accountAgeDays,
          account,
          mode: 'live',
        })
      } catch {
        return res.json({
          address: account.id,
          trustScore: account.risk.trustScore,
          riskLevel: account.risk.riskLevel,
          accountAgeDays: account.risk.accountAgeDays,
          summary: account.risk.summary,
          signals: account.risk.signals,
          account,
          mode: 'offline',
        })
      }
    } catch {
      return res.json({
        mode: 'offline',
      })
    }
  })

  // Bank Routes
  app.get('/api/bank/state', (_req, res) => {
    res.json(bankState)
  })

  app.post('/api/bank/send', (req, res) => {
    const { recipient, amount, memo = '', network = 'mainnet' } = req.body || {}
    const parsedAmount = Number(amount)
    if (!recipient || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      return res.status(400).json({ error: 'Valid recipient and positive amount are required.' })
    }
    const isTestnet = network === 'testnet'
    if (isTestnet) {
      if (parsedAmount > bankState.testnetBalance) {
        return res.status(400).json({ error: 'Insufficient Testnet balance.' })
      }
      bankState.testnetBalance = Number((bankState.testnetBalance - parsedAmount).toFixed(4))
    } else {
      if (parsedAmount > bankState.availableBalance) {
        return res.status(400).json({ error: 'Insufficient Mainnet available balance.' })
      }
      bankState.availableBalance = Number((bankState.availableBalance - parsedAmount).toFixed(4))
    }

    const addressEntry = Object.entries(KNOWN_WALLET_DIRECTORY).find(
      ([addr, handle]) =>
        handle.toLowerCase() === String(recipient).toLowerCase() || addr === recipient
    )
    const tx = {
      id: `bk-tx-${Date.now()}`,
      type: 'sent' as const,
      counterparty: addressEntry ? addressEntry[1] : String(recipient),
      counterpartyAddress: addressEntry ? addressEntry[0] : String(recipient),
      amount: parsedAmount,
      memo: memo || 'OMNI Bank transfer',
      timestamp: new Date().toISOString(),
      status: 'Completed' as const,
    }
    bankState.transactions.unshift(tx)
    return res.json({ bankState, transaction: tx })
  })

  app.post('/api/bank/invoice', (req, res) => {
    const { amount, description } = req.body || {}
    const parsedAmount = Number(amount)
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0 || !description) {
      return res.status(400).json({ error: 'Valid amount and description are required.' })
    }
    const id = `INV-${Math.floor(1000 + Math.random() * 9000)}`
    const invoice = {
      id,
      amount: parsedAmount,
      description: String(description),
      paymentLink: `https://omnihub.app/pay/${id}?amount=${parsedAmount}`,
      createdAt: new Date().toISOString(),
      status: 'Open' as const,
    }
    bankState.invoices.unshift(invoice)
    bankState.transactions.unshift({
      id: `bk-inv-${Date.now()}`,
      type: 'invoice',
      counterparty: 'Invoice Link',
      counterpartyAddress: id,
      amount: parsedAmount,
      memo: String(description),
      timestamp: new Date().toISOString(),
      status: 'Pending',
    })
    return res.json({ bankState, invoice })
  })

  app.post('/api/bank/lockup', (req, res) => {
    const { amount, durationMonths } = req.body || {}
    const parsedAmount = Number(amount)
    const duration = Number(durationMonths) as 3 | 6 | 12
    const apyMap: Record<3 | 6 | 12, number> = { 3: 6.5, 6: 9.8, 12: 14.2 }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0 || !apyMap[duration]) {
      return res.status(400).json({ error: 'Valid lockup amount and duration (3, 6, or 12 months) required.' })
    }
    if (parsedAmount > bankState.availableBalance) {
      return res.status(400).json({ error: 'Insufficient available balance to lock.' })
    }
    const apy = apyMap[duration]
    const estimatedReward = Number(((parsedAmount * (apy / 100) * duration) / 12).toFixed(2))
    const unlockAt = new Date(Date.now() + duration * 30 * 86_400_000).toISOString()

    bankState.availableBalance = Number((bankState.availableBalance - parsedAmount).toFixed(4))
    bankState.lockedBalance = Number((bankState.lockedBalance + parsedAmount).toFixed(4))
    const lockup = {
      id: `LOCK-${Math.floor(100 + Math.random() * 900)}`,
      amount: parsedAmount,
      durationMonths: duration,
      apy,
      startedAt: new Date().toISOString(),
      unlockAt,
      progressPct: 4,
      estimatedReward,
    }
    bankState.lockups.unshift(lockup)
    return res.json({ bankState, lockup })
  })

  // Market & Escrow Routes
  app.get('/api/market/state', (_req, res) => {
    res.json({ customListings, escrowOrders })
  })

  app.post('/api/market/listings', (req, res) => {
    const { title, price, category, location, description, imageUrl, stock } = req.body || {}
    const parsedPrice = Number(price)
    if (!title || !Number.isFinite(parsedPrice) || parsedPrice <= 0 || !category) {
      return res.status(400).json({ error: 'Title, price, and category are required.' })
    }
    const listing: MarketProduct = {
      id: `prod-user-${Date.now()}`,
      title: String(title),
      price: parsedPrice,
      category,
      seller: currentSession.username,
      sellerAddress: currentSession.walletAddress,
      sellerTrustScore: 96,
      rating: 5.0,
      reviewCount: 1,
      location: String(location || 'Jakarta, Indonesia'),
      description: String(description || 'Listed via OMNI Market Escrow'),
      imageUrl: typeof imageUrl === 'string' && imageUrl ? imageUrl : undefined,
      visualVariant: typeof imageUrl === 'string' && imageUrl ? 'photo' : 'vector',
      accentTone: 'violet',
      stock: Number.isFinite(Number(stock)) && Number(stock) >= 0 ? Number(stock) : 10,
      createdAt: new Date().toISOString(),
    }
    customListings.unshift(listing)
    return res.json({ listing, customListings })
  })

  app.post('/api/market/escrow', (req, res) => {
    const { productId, productTitle, amount, seller } = req.body || {}
    const parsedAmount = Number(amount)
    if (!productId || !productTitle || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      return res.status(400).json({ error: 'Valid product and amount required.' })
    }
    if (parsedAmount > bankState.availableBalance) {
      return res.status(400).json({ error: 'Insufficient Mainnet balance for escrow funding.' })
    }
    bankState.availableBalance = Number((bankState.availableBalance - parsedAmount).toFixed(4))
    bankState.lockedBalance = Number((bankState.lockedBalance + parsedAmount).toFixed(4))
    bankState.transactions.unshift({
      id: `bk-esc-${Date.now()}`,
      type: 'sent',
      counterparty: seller || 'Escrow Vault',
      counterpartyAddress: 'OMNI_ESCROW_VAULT',
      amount: parsedAmount,
      memo: `Escrow funded: ${productTitle}`,
      timestamp: new Date().toISOString(),
      status: 'Completed',
    })

    const now = new Date().toISOString()
    const order: EscrowOrder = {
      id: `ESC-${Math.floor(1000 + Math.random() * 9000)}`,
      productId,
      productTitle,
      amount: parsedAmount,
      buyer: currentSession.username,
      seller: seller || '@merchant',
      stage: 'Escrow Funded',
      fundsFrozen: false,
      createdAt: now,
      updatedAt: now,
      trackingCode: `OMNI-TRK-${Math.floor(100000 + Math.random() * 900000)}`,
      messages: [
        {
          id: `msg-${Date.now()}`,
          sender: 'OMNI Escrow System',
          role: 'system',
          text: `Escrow Funded — ${parsedAmount.toFixed(2)} Pi locked securely in escrow.`,
          timestamp: now,
        },
      ],
    }
    escrowOrders.unshift(order)
    return res.json({ order, escrowOrders, bankState })
  })

  app.patch('/api/market/escrow/:id', (req, res) => {
    const order = escrowOrders.find((o) => o.id === req.params.id)
    if (!order) return res.status(404).json({ error: 'Escrow order not found.' })
    if (order.fundsFrozen || order.stage === 'DISPUTED - Under Review') {
      return res.status(409).json({
        error: 'Escrow funds are FROZEN under Dispute Review and cannot be released.',
      })
    }
    const stages: EscrowStage[] = [
      'Escrow Funded',
      'Seller Shipped',
      'Buyer Confirmed',
      'Funds Released',
    ]
    const idx = stages.indexOf(order.stage)
    if (idx !== -1 && idx < stages.length - 1) {
      order.stage = stages[idx + 1]
      const now = new Date().toISOString()
      order.updatedAt = now
      order.messages.push({
        id: `sys-${Date.now()}`,
        sender: 'OMNI Escrow System',
        role: 'system',
        text: `${order.stage} — Escrow stage updated automatically.`,
        timestamp: now,
      })
      if (order.stage === 'Funds Released') {
        bankState.lockedBalance = Math.max(
          0,
          Number((bankState.lockedBalance - order.amount).toFixed(4))
        )
        if (order.seller === merchantState.seller) {
          merchantState.withdrawableBalance = Number(
            (merchantState.withdrawableBalance + order.amount).toFixed(2)
          )
          merchantState.salesTodayPi = Number((merchantState.salesTodayPi + order.amount).toFixed(2))
          merchantState.totalOrders += 1
        }
      }
    }
    return res.json({ order, escrowOrders, bankState, merchantState })
  })

  // Escrow Chat Route
  app.post('/api/market/escrow/:id/chat', (req, res) => {
    const order = escrowOrders.find((o) => o.id === req.params.id)
    if (!order) return res.status(404).json({ error: 'Escrow order not found.' })
    const { text, imageUrl, role = 'buyer', sender } = req.body || {}
    if ((!text || !String(text).trim()) && !imageUrl) {
      return res.status(400).json({ error: 'Message text or image is required.' })
    }
    const msgRole = role === 'seller' ? 'seller' : 'buyer'
    const msgSender =
      sender || (msgRole === 'seller' ? order.seller : order.buyer)
    order.messages.push({
      id: `chat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sender: String(msgSender),
      role: msgRole,
      text: String(text || '').trim(),
      imageUrl: typeof imageUrl === 'string' && imageUrl ? imageUrl : undefined,
      timestamp: new Date().toISOString(),
    })
    order.updatedAt = new Date().toISOString()
    return res.json({ order, escrowOrders })
  })

  // Open Dispute from Escrow
  app.post('/api/market/escrow/:id/dispute', (req, res) => {
    const order = escrowOrders.find((o) => o.id === req.params.id)
    if (!order) return res.status(404).json({ error: 'Escrow order not found.' })
    if (order.stage === 'Funds Released') {
      return res.status(400).json({ error: 'Completed orders cannot be disputed.' })
    }
    if (order.stage === 'DISPUTED - Under Review') {
      return res.json({ order, escrowOrders, disputes })
    }
    const reason =
      typeof req.body?.reason === 'string' && req.body.reason.trim()
        ? req.body.reason.trim()
        : 'Item condition or delivery discrepancy reported by buyer.'
    const now = new Date().toISOString()
    const disputeId = `DSP-${Math.floor(400 + Math.random() * 599)}`

    order.stage = 'DISPUTED - Under Review'
    order.fundsFrozen = true
    order.disputeId = disputeId
    order.updatedAt = now
    order.messages.push({
      id: `sys-dsp-${Date.now()}`,
      sender: 'OMNI Dispute Guard',
      role: 'system',
      text: `DISPUTED - Under Review (${disputeId}). Funds (${order.amount.toFixed(2)} Pi) are FROZEN and cannot be released.`,
      timestamp: now,
    })

    const newDispute: DisputeCase = {
      id: disputeId,
      orderId: order.id,
      productTitle: order.productTitle,
      amount: order.amount,
      buyer: order.buyer,
      seller: order.seller,
      reason,
      status: 'DISPUTED - Under Review',
      fundsFrozen: true,
      createdAt: now,
      updatedAt: now,
      evidence: [
        {
          id: `ev-${Date.now()}`,
          submittedBy: currentSession.username,
          note: reason,
          timestamp: now,
        },
      ],
    }
    disputes.unshift(newDispute)
    return res.json({ order, escrowOrders, dispute: newDispute, disputes })
  })

  // Dispute Center Routes
  app.get('/api/disputes', (_req, res) => {
    res.json({ disputes })
  })

  app.post('/api/disputes/:id/evidence', (req, res) => {
    const dispute = disputes.find((d) => d.id === req.params.id)
    if (!dispute) return res.status(404).json({ error: 'Dispute not found.' })
    const { note, imageUrl } = req.body || {}
    if ((!note || !String(note).trim()) && !imageUrl) {
      return res.status(400).json({ error: 'Evidence note or image is required.' })
    }
    const now = new Date().toISOString()
    dispute.evidence.push({
      id: `ev-${Date.now()}`,
      submittedBy: currentSession.username,
      note: String(note || 'Uploaded photo evidence').trim(),
      imageUrl: typeof imageUrl === 'string' && imageUrl ? imageUrl : undefined,
      timestamp: now,
    })
    dispute.updatedAt = now
    return res.json({ dispute, disputes })
  })

  app.post('/api/disputes/:id/resolve', (req, res) => {
    const dispute = disputes.find((d) => d.id === req.params.id)
    if (!dispute) return res.status(404).json({ error: 'Dispute not found.' })
    const decision = req.body?.decision === 'Refund Buyer' ? 'Refund Buyer' : 'Release to Seller'
    if (dispute.status !== 'DISPUTED - Under Review') {
      return res.json({ dispute, disputes, escrowOrders, bankState })
    }

    const now = new Date().toISOString()
    dispute.decision = decision
    dispute.fundsFrozen = false
    dispute.status =
      decision === 'Refund Buyer' ? 'Resolved - Refunded Buyer' : 'Resolved - Released to Seller'
    dispute.updatedAt = now

    const linkedOrder = escrowOrders.find((o) => o.id === dispute.orderId)
    if (linkedOrder) {
      linkedOrder.fundsFrozen = false
      linkedOrder.disputeResolution = decision
      linkedOrder.stage = decision === 'Release to Seller' ? 'Funds Released' : 'Buyer Confirmed'
      linkedOrder.updatedAt = now
      linkedOrder.messages.push({
        id: `sys-res-${Date.now()}`,
        sender: 'OMNI Dispute Admin',
        role: 'system',
        text:
          decision === 'Refund Buyer'
            ? `Admin Decision: Refund Buyer — ${dispute.amount.toFixed(2)} Pi unlocked & refunded.`
            : `Admin Decision: Release to Seller — Funds Released (${dispute.amount.toFixed(2)} Pi).`,
        timestamp: now,
      })
    }

    bankState.lockedBalance = Math.max(
      0,
      Number((bankState.lockedBalance - dispute.amount).toFixed(4))
    )
    if (decision === 'Refund Buyer') {
      bankState.availableBalance = Number((bankState.availableBalance + dispute.amount).toFixed(4))
      bankState.transactions.unshift({
        id: `bk-ref-${Date.now()}`,
        type: 'received',
        counterparty: 'OMNI Dispute Center',
        counterpartyAddress: dispute.id,
        amount: dispute.amount,
        memo: `Dispute refund (${dispute.orderId})`,
        timestamp: now,
        status: 'Completed',
      })
    } else if (dispute.seller === merchantState.seller) {
      merchantState.withdrawableBalance = Number(
        (merchantState.withdrawableBalance + dispute.amount).toFixed(2)
      )
    }

    return res.json({ dispute, disputes, escrowOrders, bankState, merchantState })
  })

  // Merchant Dashboard Pro Routes
  app.get('/api/merchant/state', (_req, res) => {
    res.json(merchantState)
  })

  app.patch('/api/merchant/product/:id', (req, res) => {
    const id = req.params.id
    const { price, stock } = req.body || {}
    const parsedPrice = price !== undefined ? Number(price) : undefined
    const parsedStock = stock !== undefined ? Number(stock) : undefined

    if (parsedPrice !== undefined && (!Number.isFinite(parsedPrice) || parsedPrice <= 0)) {
      return res.status(400).json({ error: 'Price must be positive.' })
    }
    if (parsedStock !== undefined && (!Number.isFinite(parsedStock) || parsedStock < 0)) {
      return res.status(400).json({ error: 'Stock cannot be negative.' })
    }

    const custom = customListings.find((p) => p.id === id)
    if (custom) {
      if (parsedPrice !== undefined) custom.price = parsedPrice
      if (parsedStock !== undefined) custom.stock = parsedStock
    }
    merchantState.productEdits[id] = {
      ...merchantState.productEdits[id],
      ...(parsedPrice !== undefined ? { price: parsedPrice } : {}),
      ...(parsedStock !== undefined ? { stock: parsedStock } : {}),
    }
    return res.json({ merchantState, customListings })
  })

  app.delete('/api/merchant/product/:id', (req, res) => {
    const id = req.params.id
    const idx = customListings.findIndex((p) => p.id === id)
    if (idx !== -1) {
      customListings.splice(idx, 1)
    }
    if (!merchantState.deletedProductIds.includes(id)) {
      merchantState.deletedProductIds.push(id)
    }
    return res.json({ merchantState, customListings })
  })

  app.post('/api/merchant/withdraw', (_req, res) => {
    if (merchantState.withdrawableBalance <= 0) {
      return res.status(400).json({ error: 'No merchant earnings available to withdraw.' })
    }
    const amount = merchantState.withdrawableBalance
    merchantState.withdrawableBalance = 0
    bankState.availableBalance = Number((bankState.availableBalance + amount).toFixed(4))
    bankState.transactions.unshift({
      id: `bk-mwd-${Date.now()}`,
      type: 'received',
      counterparty: 'OMNI Merchant Payout',
      counterpartyAddress: currentSession.walletAddress,
      amount,
      memo: 'Merchant earnings withdrawn to OMNI Bank',
      timestamp: new Date().toISOString(),
      status: 'Completed',
    })
    return res.json({ withdrawn: amount, merchantState, bankState })
  })

  // P2P Lending (Escrow-Backed) Routes
  app.get('/api/lending/state', (_req, res) => {
    res.json({ loans: loanOffers })
  })

  app.post('/api/lending/request', (req, res) => {
    const { amount, interestPct, durationDays, collateral, purpose } = req.body || {}
    const parsedAmt = Number(amount)
    const parsedInt = Number(interestPct)
    const parsedDur = Number(durationDays)
    if (
      !Number.isFinite(parsedAmt) ||
      parsedAmt <= 0 ||
      !Number.isFinite(parsedInt) ||
      parsedInt <= 0 ||
      !Number.isFinite(parsedDur) ||
      parsedDur <= 0
    ) {
      return res.status(400).json({ error: 'Valid positive amount, interest %, and duration are required.' })
    }
    const newLoan: LoanOffer = {
      id: `LND-${Math.floor(3200 + Math.random() * 699)}`,
      borrower: currentSession.username,
      amount: parsedAmt,
      interestPct: parsedInt,
      durationDays: parsedDur,
      collateral: String(collateral || '120% Locked Pi Vault').trim(),
      trustScore: 96,
      purpose: String(purpose || 'Ecosystem working capital request').trim(),
      status: 'Open',
      escrowFrozen: false,
      dueDate: new Date(Date.now() + parsedDur * 86_400_000).toISOString(),
      createdAt: new Date().toISOString(),
    }
    loanOffers.unshift(newLoan)
    return res.json({ loan: newLoan, loans: loanOffers })
  })

  app.post('/api/lending/:id/fund', (req, res) => {
    const loan = loanOffers.find((l) => l.id === req.params.id)
    if (!loan) return res.status(404).json({ error: 'Loan offer not found.' })
    if (loan.status !== 'Open') {
      return res.status(400).json({ error: 'Loan is already funded or closed.' })
    }
    if (loan.amount > bankState.availableBalance) {
      return res.status(400).json({ error: 'Insufficient Mainnet balance to fund loan escrow.' })
    }

    bankState.availableBalance = Number((bankState.availableBalance - loan.amount).toFixed(4))
    bankState.lockedBalance = Number((bankState.lockedBalance + loan.amount).toFixed(4))
    bankState.transactions.unshift({
      id: `bk-lnd-${Date.now()}`,
      type: 'sent',
      counterparty: loan.borrower,
      counterpartyAddress: 'OMNI_LENDING_ESCROW',
      amount: loan.amount,
      memo: `P2P Loan Escrow funded (${loan.id})`,
      timestamp: new Date().toISOString(),
      status: 'Completed',
    })

    loan.lender = currentSession.username
    loan.status = 'Active'
    loan.escrowFrozen = true
    loan.dueDate = new Date(Date.now() + loan.durationDays * 86_400_000).toISOString()

    return res.json({ loan, loans: loanOffers, bankState })
  })

  app.post('/api/lending/:id/repay', (req, res) => {
    const loan = loanOffers.find((l) => l.id === req.params.id)
    if (!loan) return res.status(404).json({ error: 'Loan not found.' })
    if (loan.status !== 'Active' && loan.status !== 'Overdue') {
      return res.status(400).json({ error: 'Only Active or Overdue loans can be repaid.' })
    }
    const interest = Number(((loan.amount * loan.interestPct) / 100).toFixed(2))
    const totalPayout = Number((loan.amount + interest).toFixed(2))

    bankState.lockedBalance = Math.max(
      0,
      Number((bankState.lockedBalance - loan.amount).toFixed(4))
    )
    bankState.availableBalance = Number((bankState.availableBalance + totalPayout).toFixed(4))
    bankState.transactions.unshift({
      id: `bk-rep-${Date.now()}`,
      type: 'received',
      counterparty: loan.borrower,
      counterpartyAddress: loan.id,
      amount: totalPayout,
      memo: `P2P Loan repaid + ${interest} Pi interest (${loan.id})`,
      timestamp: new Date().toISOString(),
      status: 'Completed',
    })

    loan.status = 'Repaid'
    loan.escrowFrozen = false

    return res.json({ loan, loans: loanOffers, bankState, interest, totalPayout })
  })

  // Staking Vault Routes
  app.get('/api/staking/state', (_req, res) => {
    res.json({ stakingState, bankState })
  })

  app.post('/api/staking/stake', (req, res) => {
    const { amount, durationMonths } = req.body || {}
    const parsedAmt = Number(amount)
    const duration = Number(durationMonths) as StakingDurationMonths
    const apyMap: Record<StakingDurationMonths, number> = { 1: 5.0, 6: 9.8, 12: 14.2 }
    if (!Number.isFinite(parsedAmt) || parsedAmt <= 0 || !apyMap[duration]) {
      return res
        .status(400)
        .json({ error: 'Valid stake amount and vault tier (1, 6, or 12 months) required.' })
    }
    if (parsedAmt > bankState.availableBalance) {
      return res.status(400).json({ error: 'Insufficient Mainnet balance to stake.' })
    }

    const apy = apyMap[duration]
    const estimatedReward = Number(((parsedAmt * (apy / 100) * duration) / 12).toFixed(2))
    const now = Date.now()
    const newPosition = {
      id: `STK-${Math.floor(410 + Math.random() * 580)}`,
      amount: parsedAmt,
      durationMonths: duration,
      apy,
      startedAt: new Date(now).toISOString(),
      unlockAt: new Date(now + duration * 30 * 86_400_000).toISOString(),
      progressPct: 4,
      rewardsEarned: 0.0,
      locked: true,
    }

    bankState.availableBalance = Number((bankState.availableBalance - parsedAmt).toFixed(4))
    bankState.lockedBalance = Number((bankState.lockedBalance + parsedAmt).toFixed(4))
    bankState.transactions.unshift({
      id: `bk-stk-${now}`,
      type: 'sent',
      counterparty: `OMNI Staking Vault (${duration}M · ${apy}% APY)`,
      counterpartyAddress: newPosition.id,
      amount: parsedAmt,
      memo: `Staked ${parsedAmt} Pi (Est. +${estimatedReward} Pi reward)`,
      timestamp: new Date(now).toISOString(),
      status: 'Completed',
    })

    stakingState.positions.unshift(newPosition)
    stakingState.totalStaked = Number(
      stakingState.positions.reduce((s, p) => s + p.amount, 0).toFixed(2)
    )
    stakingState.totalRewardsEarned = Number(
      stakingState.positions.reduce((s, p) => s + p.rewardsEarned, 0).toFixed(2)
    )

    // Advance Stake 100 Pi Quest
    const stakeQuest = rewardsState.quests.find((q) => q.id === 'QST-4')
    if (stakeQuest && stakeQuest.status === 'In Progress') {
      stakeQuest.progress = Math.min(stakeQuest.target, Math.round(stakeQuest.progress + parsedAmt))
      if (stakeQuest.progress >= stakeQuest.target) {
        stakeQuest.status = 'Done'
      }
    }

    return res.json({ position: newPosition, stakingState, bankState, rewardsState })
  })

  app.post('/api/staking/:id/unstake', (req, res) => {
    const idx = stakingState.positions.findIndex((p) => p.id === req.params.id)
    if (idx === -1) return res.status(404).json({ error: 'Staking vault position not found.' })
    const pos = stakingState.positions[idx]
    if (pos.locked) {
      return res.status(409).json({ error: 'Position is still within its lockup period.' })
    }

    const totalReturn = Number((pos.amount + pos.rewardsEarned).toFixed(2))
    bankState.lockedBalance = Math.max(
      0,
      Number((bankState.lockedBalance - pos.amount).toFixed(4))
    )
    bankState.availableBalance = Number((bankState.availableBalance + totalReturn).toFixed(4))
    bankState.transactions.unshift({
      id: `bk-unstk-${Date.now()}`,
      type: 'received',
      counterparty: `OMNI Staking Vault (${pos.id})`,
      counterpartyAddress: pos.id,
      amount: totalReturn,
      memo: `Unstaked ${pos.amount} Pi + ${pos.rewardsEarned} Pi rewards`,
      timestamp: new Date().toISOString(),
      status: 'Completed',
    })

    stakingState.positions.splice(idx, 1)
    stakingState.totalStaked = Number(
      stakingState.positions.reduce((s, p) => s + p.amount, 0).toFixed(2)
    )
    stakingState.totalRewardsEarned = Number(
      stakingState.positions.reduce((s, p) => s + p.rewardsEarned, 0).toFixed(2)
    )

    return res.json({ unstaked: totalReturn, stakingState, bankState })
  })

  // OMNI Social Feed Routes
  app.get('/api/social/feed', (_req, res) => {
    res.json({ posts: socialPosts, following: Array.from(socialFollowing) })
  })

  app.post('/api/social/posts', (req, res) => {
    const { caption, hashtags, imageKey, productTag, pricePi } = req.body || {}
    if (!caption || !String(caption).trim()) {
      return res.status(400).json({ error: 'Post caption is required.' })
    }
    const parsedHashtags = Array.isArray(hashtags)
      ? hashtags.map((h) => (String(h).startsWith('#') ? String(h) : `#${h}`))
      : ['#PiCommerce', '#EscrowSafe']

    const newPost: SocialPost = {
      id: `PST-${Math.floor(110 + Math.random() * 880)}`,
      author: 'Kosasih Studio',
      handle: currentSession.username,
      authorRole: 'Verified Pioneer Merchant',
      location: 'Bandung, Indonesia',
      caption: String(caption).trim(),
      hashtags: parsedHashtags,
      imageKey: imageKey || 'watch',
      productTag: productTag ? String(productTag).trim() : undefined,
      pricePi: Number.isFinite(Number(pricePi)) && Number(pricePi) > 0 ? Number(pricePi) : undefined,
      likes: 1,
      likedByMe: true,
      comments: [],
      createdAt: new Date().toISOString(),
    }
    socialPosts.unshift(newPost)
    return res.json({ post: newPost, posts: socialPosts, following: Array.from(socialFollowing) })
  })

  app.post('/api/social/posts/:id/like', (req, res) => {
    const post = socialPosts.find((p) => p.id === req.params.id)
    if (!post) return res.status(404).json({ error: 'Post not found.' })
    post.likedByMe = !post.likedByMe
    post.likes = Math.max(0, post.likes + (post.likedByMe ? 1 : -1))
    return res.json({ post, posts: socialPosts })
  })

  app.post('/api/social/posts/:id/comment', (req, res) => {
    const post = socialPosts.find((p) => p.id === req.params.id)
    if (!post) return res.status(404).json({ error: 'Post not found.' })
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : ''
    if (!text) return res.status(400).json({ error: 'Comment text is required.' })
    post.comments.push({
      id: `cmt-${Date.now()}`,
      author: currentSession.username,
      text,
      timestamp: new Date().toISOString(),
    })
    return res.json({ post, posts: socialPosts })
  })

  app.post('/api/social/follow', (req, res) => {
    const handle = typeof req.body?.handle === 'string' ? req.body.handle.trim() : ''
    if (!handle) return res.status(400).json({ error: 'Target handle is required.' })
    if (socialFollowing.has(handle)) {
      socialFollowing.delete(handle)
    } else {
      socialFollowing.add(handle)
    }
    return res.json({ following: Array.from(socialFollowing) })
  })

  // Rewards & Quest Routes
  app.get('/api/rewards/state', (_req, res) => {
    res.json(rewardsState)
  })

  app.post('/api/rewards/invite', (_req, res) => {
    const inviteQuest = rewardsState.quests.find((q) => q.id === 'QST-2')
    if (inviteQuest && inviteQuest.status === 'In Progress') {
      inviteQuest.progress = Math.min(inviteQuest.target, inviteQuest.progress + 1)
      if (inviteQuest.progress >= inviteQuest.target) {
        inviteQuest.status = 'Done'
      }
    }
    return res.json(rewardsState)
  })

  app.post('/api/rewards/claim', (req, res) => {
    const { type, questId } = req.body || {}
    let rewardPi = 0
    let memo = ''

    if (type === 'streak') {
      if (rewardsState.streakClaimedToday) {
        return res.status(400).json({ error: 'Daily streak reward already claimed today.' })
      }
      rewardsState.streakClaimedToday = true
      rewardPi = rewardsState.streakRewardPi
      memo = `Daily Login Streak (${rewardsState.streakDays} Days) Reward`
    } else {
      const quest = rewardsState.quests.find((q) => q.id === questId)
      if (!quest) return res.status(404).json({ error: 'Quest not found.' })
      if (quest.status !== 'Done') {
        return res.status(400).json({ error: 'Quest must be completed before claiming.' })
      }
      quest.status = 'Claimed'
      rewardPi = quest.rewardPi
      memo = `Quest Reward: ${quest.title}`
    }

    bankState.availableBalance = Number((bankState.availableBalance + rewardPi).toFixed(4))
    bankState.transactions.unshift({
      id: `bk-qst-${Date.now()}`,
      type: 'received',
      counterparty: 'OMNI Rewards Hub',
      counterpartyAddress: 'OMNI_REWARDS_TREASURY',
      amount: rewardPi,
      memo,
      timestamp: new Date().toISOString(),
      status: 'Completed',
    })

    rewardsState.totalClaimedPi = Number((rewardsState.totalClaimedPi + rewardPi).toFixed(2))
    const me = rewardsState.leaderboard.find((e) => e.handle === currentSession.username)
    if (me) {
      me.totalRewardsPi = Number((me.totalRewardsPi + rewardPi).toFixed(2))
      if (type !== 'streak') me.questsCompleted += 1
      rewardsState.leaderboard.sort((a, b) => b.totalRewardsPi - a.totalRewardsPi)
      rewardsState.leaderboard.forEach((entry, idx) => {
        entry.rank = idx + 1
      })
    }

    return res.json({ creditedPi: rewardPi, rewardsState, bankState })
  })

  // KYC Verification Routes
  app.get('/api/kyc/state', (_req, res) => {
    res.json(kycState)
  })

  app.post('/api/kyc/verify', (req, res) => {
    const targetHandle =
      typeof req.body?.handle === 'string' ? req.body.handle.trim() : currentSession.username
    const seller = kycState.sellers.find(
      (s) => s.handle.toLowerCase() === targetHandle.toLowerCase()
    )

    if (seller) {
      seller.status = 'VERIFIED'
      seller.trustScore = Math.max(seller.trustScore, 94)
      seller.dailyLimitPi = 5000
    } else if (targetHandle.toLowerCase() === kycState.handle.toLowerCase()) {
      kycState.status = 'VERIFIED'
      kycState.trustScore = 98
      kycState.dailyLimitPi = 5000
      kycState.steps.forEach((step) => {
        step.status = 'DONE'
      })
    } else {
      kycState.sellers.unshift({
        handle: targetHandle.startsWith('@') ? targetHandle : `@${targetHandle}`,
        displayName: `${targetHandle} Pioneer Store`,
        status: 'VERIFIED',
        trustScore: 94,
        city: 'Indonesia',
        dailyLimitPi: 5000,
      })
    }

    return res.json(kycState)
  })

  // Global Chat Room Routes
  app.get('/api/chat/state', (_req, res) => {
    res.json(globalChatState)
  })

  app.post('/api/chat/send', (req, res) => {
    const { roomId, category, text } = req.body || {}
    const cleanText = typeof text === 'string' ? text.trim() : ''
    if (!cleanText) {
      return res.status(400).json({ error: 'Chat message cannot be empty.' })
    }
    const validRoomIds: GlobalChatRoomId[] = [
      'global-trading',
      'indonesia',
      'philippines',
      'nigeria',
    ]
    const targetRoom: GlobalChatRoomId = validRoomIds.includes(roomId) ? roomId : 'global-trading'
    const validCategories: GlobalChatCategory[] = ['Trading', 'Help', 'Scam Alert']
    const targetCategory: GlobalChatCategory = validCategories.includes(category)
      ? category
      : 'Trading'

    const message = {
      id: `gc-${Date.now()}`,
      roomId: targetRoom,
      sender: currentSession.username,
      badge: 'Verified' as const,
      category: targetCategory,
      text: cleanText,
      timestamp: new Date().toISOString(),
    }
    globalChatState.messages.push(message)
    return res.json({ message, state: globalChatState })
  })

  // OMNI Pay QR (Escrow-Protected) Routes
  app.get('/api/payqr/state', (_req, res) => {
    res.json({ payQrState, bankState })
  })

  app.post('/api/payqr/generate', (req, res) => {
    const parsedAmt = Number(req.body?.amount)
    if (!Number.isFinite(parsedAmt) || parsedAmt <= 0) {
      return res.status(400).json({ error: 'Enter a valid positive Pi amount.' })
    }
    payQrState.requestedAmount = Number(parsedAmt.toFixed(2))
    payQrState.qrPayload = `omni://pay/${payQrState.receiveHandle}?amount=${payQrState.requestedAmount.toFixed(
      2
    )}&escrow=true&ref=QR-${Math.floor(1000 + Math.random() * 8999)}`
    return res.json({ payQrState })
  })

  app.post('/api/payqr/scan-pay', (req, res) => {
    const { merchantName, amount } = req.body || {}
    const parsedAmt = Number(amount)
    const targetMerchant =
      typeof merchantName === 'string' && merchantName.trim()
        ? merchantName.trim()
        : 'Warung Bu Tini'

    if (!Number.isFinite(parsedAmt) || parsedAmt <= 0) {
      return res.status(400).json({ error: 'Valid QR payment amount required.' })
    }
    if (parsedAmt > bankState.availableBalance) {
      return res.status(400).json({ error: 'Insufficient Mainnet balance for QR payment.' })
    }

    const now = Date.now()
    const escrowCode = `ESC-QR-${Math.floor(1000 + Math.random() * 8999)}`
    bankState.availableBalance = Number((bankState.availableBalance - parsedAmt).toFixed(4))
    bankState.lockedBalance = Number((bankState.lockedBalance + parsedAmt).toFixed(4))
    bankState.transactions.unshift({
      id: `bk-qr-${now}`,
      type: 'sent',
      counterparty: targetMerchant,
      counterpartyAddress: escrowCode,
      amount: parsedAmt,
      memo: `OMNI Pay QR Escrow -> ${targetMerchant}`,
      timestamp: new Date(now).toISOString(),
      status: 'Completed',
    })

    const payment = {
      id: `QR-${Math.floor(9110 + Math.random() * 880)}`,
      direction: 'paid' as const,
      counterparty: targetMerchant,
      amount: Number(parsedAmt.toFixed(2)),
      memo: 'QR Merchant Scan (Escrow Protected)',
      escrowStatus: 'Escrow Protected' as const,
      escrowCode,
      timestamp: new Date(now).toISOString(),
    }
    payQrState.payments.unshift(payment)
    return res.json({ payment, payQrState, bankState })
  })

  app.post('/api/payqr/:id/release', (req, res) => {
    const payment = payQrState.payments.find((p) => p.id === req.params.id)
    if (!payment) return res.status(404).json({ error: 'QR payment not found.' })
    if (payment.escrowStatus === 'Escrow Released') {
      return res.json({ payment, payQrState, bankState })
    }
    payment.escrowStatus = 'Escrow Released'
    bankState.lockedBalance = Math.max(
      0,
      Number((bankState.lockedBalance - payment.amount).toFixed(4))
    )
    return res.json({ payment, payQrState, bankState })
  })

  // Node Telemetry Routes
  app.get('/api/nodes', (_req, res) => {
    res.json({
      validators: nodeValidators,
      myNode: {
        name: 'Kosasih-Home-Node-01',
        status: 'Online',
        uptime: 99.64,
        validatedToday: 14920,
        globalRank: 184,
        indonesiaRank: 12,
        cpuPct: 38,
        ramPct: 62,
        diskPct: 54,
        syncProgress: 100,
        latestLedger: 54_218_912,
        alerts: [
          {
            id: 'alt-1',
            severity: 'warning',
            message: 'Your node was offline 2 hours ago — auto-recovered at ledger #54,218,104.',
            time: '2 hours ago',
          },
          {
            id: 'alt-2',
            severity: 'info',
            message: 'Stellar-Core consensus quorum synced with 24 peer validators.',
            time: '12 mins ago',
          },
        ],
      },
    })
  })

  // Auth Session Route (Pi SDK simulation + Email Auth)
  app.get('/api/auth/session', (_req, res) => {
    res.json(currentSession)
  })

  app.post('/api/auth/session', (req, res) => {
    const { method, username, email, authenticated } = req.body || {}
    if (authenticated === false) {
      currentSession = {
        ...currentSession,
        authenticated: false,
      }
      return res.json(currentSession)
    }
    currentSession = {
      authenticated: true,
      method: method === 'email' ? 'email' : 'pioneer-sdk',
      username: username ? (String(username).startsWith('@') ? username : `@${username}`) : '@kosasih',
      email: email || currentSession.email,
      walletAddress: currentSession.walletAddress,
      verified: true,
    }
    return res.json(currentSession)
  })

  // WebSocket broadcast every 10s for real-time live transaction updates
  wss.on('connection', (ws) => {
    ws.send(JSON.stringify({ type: 'connected', message: 'OMNI HUB live stream active' }))
  })

  setInterval(async () => {
    if (wss.clients.size === 0) return
    try {
      const overview = await getExplorerOverview('testnet')
      const payload = JSON.stringify({
        type: 'horizon_tick',
        transactions: overview.transactions.slice(0, 8),
        latestLedger: overview.latestLedger,
        timestamp: new Date().toISOString(),
      })
      wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(payload)
        }
      })
    } catch {
      // ignore transient poll errors
    }
  }, 10_000)

  // Ensure /api/* never leaks Vite HTML pages on 404 or Express errors
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found' })
  })

  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (req.path.startsWith('/api')) {
      return res.status(err?.statusCode || 500).json({
        error: err?.message || 'Internal API error',
      })
    }
    return next(err)
  })

  // Vite dev middleware or production static serving
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    })
    app.use(vite.middlewares)
  } else {
    const distDir = path.resolve(__dirname, 'dist')
    app.use(express.static(distDir))
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'))
    })
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`OMNI HUB server running at http://0.0.0.0:${PORT}`)
  })
}

startServer().catch((err) => {
  console.error('Failed to start OMNI HUB server:', err)
  process.exit(1)
})
