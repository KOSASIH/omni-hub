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
  EscrowOrder,
  EscrowStage,
  MarketProduct,
  NetworkId,
  NodeValidator,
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
    createdAt: new Date(Date.now() - 16 * 3_600_000).toISOString(),
    updatedAt: new Date(Date.now() - 4 * 3_600_000).toISOString(),
    trackingCode: 'JNE-OMNI-8829104',
  },
]

const customListings: MarketProduct[] = []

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
    const { title, price, category, location, description, imageUrl } = req.body || {}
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

    const order: EscrowOrder = {
      id: `ESC-${Math.floor(1000 + Math.random() * 9000)}`,
      productId,
      productTitle,
      amount: parsedAmount,
      buyer: currentSession.username,
      seller: seller || '@merchant',
      stage: 'Escrow Funded',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      trackingCode: `OMNI-TRK-${Math.floor(100000 + Math.random() * 900000)}`,
    }
    escrowOrders.unshift(order)
    return res.json({ order, escrowOrders, bankState })
  })

  app.patch('/api/market/escrow/:id', (req, res) => {
    const order = escrowOrders.find((o) => o.id === req.params.id)
    if (!order) return res.status(404).json({ error: 'Escrow order not found.' })
    const stages: EscrowStage[] = [
      'Escrow Funded',
      'Seller Shipped',
      'Buyer Confirmed',
      'Funds Released',
    ]
    const idx = stages.indexOf(order.stage)
    if (idx < stages.length - 1) {
      order.stage = stages[idx + 1]
      order.updatedAt = new Date().toISOString()
      if (order.stage === 'Funds Released') {
        bankState.lockedBalance = Math.max(
          0,
          Number((bankState.lockedBalance - order.amount).toFixed(4))
        )
      }
    }
    return res.json({ order, escrowOrders, bankState })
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
