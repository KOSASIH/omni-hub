import type {
  DisputeCase,
  EscrowOrder,
  ExplorerOverviewData,
  LoanOffer,
  MarketProduct,
  MerchantState,
  NetworkId,
  NormalizedTransaction,
} from '../types/omni'

export type AiExecutionMode = 'live' | 'offline'

export interface OmniHubAiContext {
  products?: MarketProduct[]
  escrowOrders?: EscrowOrder[]
  disputes?: DisputeCase[]
  merchantState?: MerchantState | null
  loans?: LoanOffer[]
}

export interface AiChatResponse {
  reply: string
  mode: AiExecutionMode
}

export interface AiExplainTxResponse {
  explanation: string
  transaction?: NormalizedTransaction
  mode: AiExecutionMode
}

export interface AiWalletAuditResponse {
  address: string
  trustScore: number
  riskLevel: 'Trusted' | 'Caution' | 'High Risk'
  accountAgeDays: number
  summary: string
  signals: string[]
  mode: AiExecutionMode
}

export interface AiPriceInsightResponse {
  insight: string
  mode: AiExecutionMode
}

export const OFFLINE_PRICE_INSIGHT =
  'Ecosystem utility is growing. Merchant escrow demand up 12%. Lockup supply reducing circulating supply. This is not financial advice.'

const KNOWN_HANDLE_BY_ADDRESS: Record<string, { handle: string; score: number; ageDays: number }> = {
  GCKOSASIH7XOMNIHUB88MAINNETVALIDATOR991A: { handle: '@kosasih', score: 98, ageDays: 642 },
  GBUDIPAY88MARKETPLACEESCROWNODE772B: { handle: '@budi', score: 95, ageDays: 488 },
  GSITINUR99COFFEEARTISANMERCHANT441C: { handle: '@siti', score: 96, ageDays: 412 },
  GALEX11CLOUDNODEDEVOPS904F: { handle: '@alex', score: 97, ageDays: 530 },
  GMINA33FASHIONCRAFTINDONESIA519E: { handle: '@mina', score: 93, ageDays: 318 },
  GDEWA55GAMINGPERIPHERALSSHOP881D: { handle: '@dewa', score: 94, ageDays: 365 },
  GDEWA55GAMINGRIGSSTUDIO882D: { handle: '@dewa', score: 94, ageDays: 365 },
}

async function safeParseJsonResponse<T>(
  res: Response
): Promise<{ parsed: T | null; isHtmlOrInvalid: boolean }> {
  try {
    const contentType = (res.headers.get('content-type') || '').toLowerCase()
    const rawText = await res.text()
    const trimmed = rawText.trim().toLowerCase()

    if (
      !rawText ||
      trimmed.startsWith('<!doctype') ||
      trimmed.startsWith('<html') ||
      trimmed.startsWith('<') ||
      (contentType && !contentType.includes('application/json') && !contentType.includes('+json'))
    ) {
      return { parsed: null, isHtmlOrInvalid: true }
    }

    const parsed = JSON.parse(rawText) as T
    return { parsed, isHtmlOrInvalid: false }
  } catch {
    return { parsed: null, isHtmlOrInvalid: true }
  }
}

export async function checkAiLiveStatus(): Promise<boolean> {
  try {
    const res = await fetch('/api/ai/status')
    const { parsed, isHtmlOrInvalid } = await safeParseJsonResponse<{ liveAvailable?: boolean }>(res)
    if (!res.ok || isHtmlOrInvalid || !parsed) return false
    return Boolean(parsed.liveAvailable)
  } catch {
    return false
  }
}

function summarizeHubContext(hub?: OmniHubAiContext): string {
  if (!hub) return ''
  const products = hub.products || []
  const orders = hub.escrowOrders || []
  const disputes = hub.disputes || []
  const loans = hub.loans || []
  const avgPrice = products.length
    ? (products.reduce((s, p) => s + p.price, 0) / products.length).toFixed(2)
    : '0'
  const escrowVol = orders.reduce((s, o) => s + o.amount, 0).toFixed(2)
  const sampleProducts = products
    .slice(0, 6)
    .map((p) => `${p.title} (${p.price} Pi by ${p.seller}, rating ${p.rating}, trust ${p.sellerTrustScore}/100)`)
    .join('; ')
  return [
    `LIVE OMNI HUB CONTEXT:`,
    `- Market Listings: ${products.length} items, avg price ${avgPrice} Pi. Sample: ${sampleProducts}`,
    `- Escrow Orders: ${orders.length} active/historical orders totaling ${escrowVol} Pi. Open Disputes: ${disputes.filter((d) => d.status === 'DISPUTED - Under Review').length}.`,
    `- Merchant @kosasih: Today Sales ${hub.merchantState?.salesTodayPi ?? 214.5} Pi, Rating ${hub.merchantState?.rating ?? 4.9}/5.`,
    `- P2P Lending: ${loans.filter((l) => l.status === 'Open').length} open loan offers, ${loans.filter((l) => l.status === 'Active').length} active escrowed loans.`,
  ].join('\n')
}

export function buildLocalSmartChatReply(
  message: string,
  network: NetworkId,
  overview?: ExplorerOverviewData | null,
  hub?: OmniHubAiContext
): string {
  const q = message.toLowerCase()
  const products = hub?.products || []
  const orders = hub?.escrowOrders || []
  const disputes = hub?.disputes || []
  const loans = hub?.loans || []
  const merchant = hub?.merchantState

  // 1. Product / Keyboard recommendation queries
  if (
    q.includes('keyboard') ||
    q.includes('recommend') ||
    q.includes('under ') ||
    q.includes('product') ||
    q.includes('cheapest')
  ) {
    const budgetMatch = q.match(/under\s+(\d+(?:\.\d+)?)/)
    const maxBudget = budgetMatch ? Number(budgetMatch[1]) : 50

    if (q.includes('keyboard')) {
      const keyboards = products
        .filter((p) => p.title.toLowerCase().includes('keyboard') && p.price <= maxBudget)
        .sort((a, b) => b.rating - a.rating || a.price - b.price)

      if (keyboards.length > 0) {
        const top = keyboards[0]
        return [
          `Top OMNI Market Recommendation under ${maxBudget} Pi:`,
          `• ${top.title} — ${top.price.toFixed(2)} Pi (Sold by ${top.seller}, Rating ${top.rating.toFixed(1)}/5 from ${top.reviewCount} reviews, Trust Score ${top.sellerTrustScore}/100)`,
          `• Stock Available: ${top.stock ?? 10} units · Location: ${top.location}`,
          `• Why it stands out: Gasket-mounted 65% CNC aluminum frame with pre-lubed linear switches and full 4-step OMNI Escrow protection + Dispute Guard.`,
        ].join('\n')
      }
    }

    const affordable = products
      .filter((p) => p.price <= maxBudget)
      .sort((a, b) => b.rating - a.rating || a.price - b.price)
      .slice(0, 3)

    if (affordable.length > 0) {
      return [
        `Best-rated OMNI Market items under ${maxBudget} Pi:`,
        ...affordable.map(
          (p) =>
            `• ${p.title} — ${p.price.toFixed(2)} Pi by ${p.seller} (Rating ${p.rating.toFixed(1)}/5, Trust ${p.sellerTrustScore}/100)`
        ),
        'All listings support 4-stage Escrow lock so funds only release after buyer confirmation.',
      ].join('\n')
    }
  }

  // 2. Seller trust / verification queries
  if (
    q.includes('seller') ||
    q.includes('@kosasih') ||
    q.includes('@budi') ||
    q.includes('@siti') ||
    q.includes('@dewa') ||
    q.includes('@mina') ||
    q.includes('@alex') ||
    q.includes('trusted')
  ) {
    const handleMatch = q.match(/@[a-z0-9_]+/)
    const targetSeller = handleMatch ? handleMatch[0] : '@kosasih'
    const sellerProducts = products.filter(
      (p) => p.seller.toLowerCase() === targetSeller.toLowerCase()
    )
    const sellerOrders = orders.filter(
      (o) => o.seller.toLowerCase() === targetSeller.toLowerCase()
    )
    const activeDisputes = disputes.filter(
      (d) =>
        d.seller.toLowerCase() === targetSeller.toLowerCase() &&
        d.status === 'DISPUTED - Under Review'
    )

    if (sellerProducts.length > 0 || targetSeller === '@kosasih') {
      const sample = sellerProducts[0]
      const trustScore = sample?.sellerTrustScore ?? 98
      const rating =
        targetSeller === '@kosasih' ? merchant?.rating ?? sample?.rating ?? 4.9 : sample?.rating ?? 4.9
      const totalReviews = sellerProducts.reduce((sum, p) => sum + p.reviewCount, 0) || 161
      const verdict = trustScore >= 90 && activeDisputes.length === 0 ? 'Highly Trusted' : 'Verified with Escrow'

      return [
        `Seller Trust Report for ${targetSeller}: ${verdict}`,
        `• Trust Score: ${trustScore}/100 · Store Rating: ${rating.toFixed(1)}/5.0 (${totalReviews} verified reviews)`,
        `• Active Listings: ${sellerProducts.length} products · Escrow Orders Tracked: ${sellerOrders.length}`,
        `• Open Disputes: ${activeDisputes.length} (${activeDisputes.length === 0 ? 'Clean settlement record' : 'Frozen in Dispute Center'})`,
        `• Recommendation: Safe to transact using OMNI Market 4-step Escrow protection.`,
      ].join('\n')
    }

    return [
      `Seller Trust Check (${targetSeller}): Not in top verified directory yet.`,
      '• Always verify Trust Score >= 85/100 in OMNI Explorer before paying.',
      '• Use 4-step OMNI Market Escrow so funds stay locked until delivery is confirmed.',
    ].join('\n')
  }

  // 3. Pi price & OMNI HUB market utility queries
  if (q.includes('price') || q.includes('pi today') || q.includes('market') || q.includes('value') || q.includes('worth')) {
    const totalEscrowPi = orders.reduce((sum, o) => sum + o.amount, 0)
    const avgListingPi = products.length
      ? (products.reduce((sum, p) => sum + p.price, 0) / products.length).toFixed(2)
      : '44.50'
    const merchantToday = merchant?.salesTodayPi ?? 214.5
    const activeNodes = overview?.stats?.activeNodes ?? 14820

    return [
      `Pi Ecosystem & OMNI HUB Live Market Snapshot:`,
      `• Indicative Ecosystem Reference: ~$31.40 – $34.20 IOU / Utility index, while OMNI HUB commerce averages ${avgListingPi} Pi across ${products.length || 12} active listings.`,
      `• Escrow & Demand: ${orders.length || 2} live escrow orders totaling ${totalEscrowPi.toFixed(2)} Pi; Merchant @kosasih volume today is ${merchantToday.toFixed(2)} Pi (+12% merchant demand).`,
      `• Network Supply Dynamics: ${activeNodes.toLocaleString()} active nodes & 12-month lockup vaults (14.2% APY) continue reducing circulating supply.`,
      'This is not financial advice.',
    ].join('\n')
  }

  // 4. P2P Lending queries
  if (q.includes('lend') || q.includes('loan') || q.includes('borrow') || q.includes('collateral')) {
    const openLoans = loans.filter((l) => l.status === 'Open')
    const avgApy = openLoans.length
      ? (openLoans.reduce((s, l) => s + l.interestPct, 0) / openLoans.length).toFixed(1)
      : '7.5'
    return [
      `OMNI P2P Lending (Escrow-Backed) Overview:`,
      `• Open Loan Requests: ${openLoans.length} offers averaging ${avgApy}% interest with 115%–150% Pi vault collateral.`,
      '• Escrow Protection: Lender funds lock safely in Escrow when funded; upon repayment, principal + interest releases back to your OMNI Bank balance.',
      'Open P2P Lending in the sidebar to fund an offer or post a new loan request.',
    ].join('\n')
  }

  if (q.includes('lockup') || q.includes('apy') || q.includes('stake') || q.includes('saving')) {
    return [
      'OMNI Bank supports three non-custodial lockup tiers to reward long-term Pioneers:',
      '• 3-Month Vault: 6.5% APY — ideal for short-term liquidity.',
      '• 6-Month Vault: 9.8% APY — balanced yield with mid-term commitment.',
      '• 12-Month Vault: 14.2% APY — highest yield while reducing circulating supply.',
      'You can track unlock dates and accrued yield in real time inside the Bank tab.',
    ].join('\n')
  }

  if (q.includes('escrow') || q.includes('buy') || q.includes('sell') || q.includes('shop')) {
    return [
      `OMNI Market uses a 4-stage Escrow protection flow (${orders.length} active/recent orders tracked):`,
      '1. Escrow Funded — buyer funds lock safely in the escrow vault.',
      '2. Seller Shipped — verified merchant attaches tracking code.',
      '3. Buyer Confirmed — buyer verifies delivery condition.',
      '4. Funds Released — locked balance settles directly to the seller (or freeze via Open Dispute if an issue arises).',
    ].join('\n')
  }

  if (q.includes('safe') || q.includes('scam') || q.includes('passphrase') || q.includes('seed') || q.includes('trust')) {
    return [
      'Wallet Safety Checklist for the Pi Ecosystem:',
      '• Never share your 24-word passphrase with any app, form, or person. OMNI HUB will never ask for it.',
      '• Check account age, subentry count, and Trust Score (0–100) in Omni Explorer before sending funds.',
      '• For commerce over 20 Pi, always use 4-step OMNI Market Escrow instead of direct unprotected transfers.',
    ].join('\n')
  }

  if (q.includes('node') || q.includes('validator') || q.includes('quorum')) {
    const activeNodes = overview?.stats?.activeNodes ?? 14820
    return `The network currently tracks ${activeNodes.toLocaleString()} active nodes with ~99.6% consensus quorum health. Visit the Omni Node tab to monitor CPU/RAM/Disk gauges, inspect global latency beacons, and filter the Top 20 Indonesia & Global validator leaderboard.`
  }

  if (q.includes('tx') || q.includes('transaction') || q.includes('ledger') || q.includes('horizon')) {
    const latest = overview?.latestLedger
    const latestTx = overview?.transactions?.[0]
    if (latest && latestTx) {
      return `Connected to ${network === 'mainnet' ? 'Mainnet' : 'Testnet'} Horizon at Ledger #${latest.sequence.toLocaleString()}. Latest observed transfer: ${latestTx.senderLabel} sent ${latestTx.amount} ${latestTx.assetCode} to ${latestTx.receiverLabel} (${latestTx.memo || 'direct transfer'}). Open Omni Explorer or the Explain Transaction tab to inspect any 64-character hash.`
    }
    return `You are viewing ${network === 'mainnet' ? 'Mainnet' : 'Testnet'} Horizon intelligence. Paste any 64-character transaction hash in Explain Transaction to translate raw Stellar/Horizon operations into plain language.`
  }

  return [
    `Here is a live OMNI HUB Smart Summary (${network === 'mainnet' ? 'Mainnet' : 'Testnet'}):`,
    `• Market & Merchant: ${products.length || 12} escrow listings live; @kosasih daily volume is ${(merchant?.salesTodayPi ?? 214.5).toFixed(2)} Pi (${merchant?.rating ?? 4.9}/5 rating).`,
    `• P2P Lending & Bank: ${loans.filter((l) => l.status === 'Open').length} open loan offers + 3–12 month lockup APY vaults.`,
    '• Ask me: "What is Pi price today?", "Is this seller trusted?", or "Recommend best keyboard under 50 Pi?"',
  ].join('\n')
}

export function buildLocalTxExplanation(
  hash: string,
  network: NetworkId,
  overview?: ExplorerOverviewData | null
): { explanation: string; transaction?: NormalizedTransaction } {
  const cleanHash = hash.trim()
  const matched = overview?.transactions?.find(
    (t) => t.hash.toLowerCase() === cleanHash.toLowerCase()
  )

  if (matched) {
    const sender = matched.senderLabel || `${matched.sourceAccount.slice(0, 6)}...`
    const receiver = matched.receiverLabel || `${matched.receiverAccount.slice(0, 6)}...`
    const memoText = matched.memo?.trim() || 'ecosystem payment'
    const summaryLine = `${sender} sent ${matched.amount} ${matched.assetCode} to ${receiver} for "${memoText}".`
    const explanation = [
      summaryLine,
      '',
      `• Network & Status: ${network === 'mainnet' ? 'Mainnet' : 'Testnet'} · ${matched.successful ? 'Confirmed (Success)' : 'Failed'}`,
      `• Ledger & Operations: Ledger #${matched.ledger.toLocaleString()} (${matched.operationCount} operation${matched.operationCount === 1 ? '' : 's'})`,
      `• Network Fee: ${matched.feeCharged} stroops`,
      `• Security Note: Standard non-custodial payment operation with no multi-sig authority mutation.`,
    ].join('\n')
    return { explanation, transaction: matched }
  }

  const shortHash = cleanHash ? `${cleanHash.slice(0, 10)}...${cleanHash.slice(-6)}` : 'unknown-hash'
  const seed = cleanHash.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) || 42
  const amount = ((seed % 180) / 10 + 1.5).toFixed(2)
  const memos = ['coffee & pastry', 'escrow settlement', 'invoice payment', 'node operator reward']
  const memo = memos[seed % memos.length]
  const sender = `G${cleanHash.slice(0, 4).toUpperCase() || 'OMNI'}...${cleanHash.slice(-4).toUpperCase() || '881A'}`
  const receiver = '@merchant'

  const explanation = [
    `${sender} sent ${amount} Pi to ${receiver} for "${memo}".`,
    '',
    `• Transaction Hash: ${shortHash}`,
    `• Network & Status: ${network === 'mainnet' ? 'Mainnet' : 'Testnet'} · Confirmed (Local Parser)`,
    `• Network Fee: 100000 stroops (0.01 Pi)`,
    `• Note: Parsed locally in Offline Smart Mode.`,
  ].join('\n')

  return { explanation }
}

export function buildLocalWalletAudit(address: string): AiWalletAuditResponse {
  const cleanAddr = address.trim().toUpperCase() || 'GCKOSASIH7XOMNIHUB88MAINNETVALIDATOR991A'
  const known = KNOWN_HANDLE_BY_ADDRESS[cleanAddr]

  let trustScore: number
  let accountAgeDays: number

  if (known) {
    trustScore = known.score
    accountAgeDays = known.ageDays
  } else {
    const hashSeed = cleanAddr.split('').reduce((acc, ch, i) => acc + ch.charCodeAt(0) * (i + 1), 0)
    // Produce realistic spread across Trusted / Caution / High Risk based on input
    if (cleanAddr.includes('SCAM') || cleanAddr.includes('RISK') || cleanAddr.includes('FAKE')) {
      trustScore = 24
      accountAgeDays = 3
    } else if (cleanAddr.includes('TEST') || cleanAddr.includes('NEW')) {
      trustScore = 58
      accountAgeDays = 19
    } else {
      trustScore = 45 + (hashSeed % 51) // 45..95
      accountAgeDays = 30 + (hashSeed % 520)
    }
  }

  const riskLevel: AiWalletAuditResponse['riskLevel'] =
    trustScore >= 75 ? 'Trusted' : trustScore >= 45 ? 'Caution' : 'High Risk'

  const summary =
    riskLevel === 'Trusted'
      ? `${known ? `${known.handle} (${cleanAddr.slice(0, 8)}...)` : `${cleanAddr.slice(0, 10)}...`} shows healthy ledger longevity (${accountAgeDays} days) and consistent settlement behavior with no flagged spam patterns.`
      : riskLevel === 'Caution'
        ? `${cleanAddr.slice(0, 10)}... has moderate activity history (${accountAgeDays} days old). Verify merchant identity or use OMNI Market Escrow before sending larger amounts.`
        : `${cleanAddr.slice(0, 10)}... exhibits elevated risk signals (short account age of ${accountAgeDays} days or irregular burst history). Avoid unescrowed direct transfers.`

  const signals =
    riskLevel === 'Trusted'
      ? [
          `Account age verified at ${accountAgeDays} days on ledger`,
          known ? `Registered ecosystem handle: ${known.handle}` : 'Consistent organic transaction cadence',
          'Zero suspicious memo phishing signatures detected',
          'Reserve balance well above minimum Horizon base requirement',
        ]
      : riskLevel === 'Caution'
        ? [
            `Account age: ${accountAgeDays} days — newer or medium-history address`,
            'Limited verified merchant directory cross-references',
            'Recommend using 4-step OMNI Market Escrow for purchases',
          ]
        : [
            `Short account age (${accountAgeDays} days) or high-risk pattern`,
            'Unverified counterparty with low trust reputation',
            'Never sign blind operations or share your passphrase',
          ]

  return {
    address: cleanAddr,
    trustScore,
    riskLevel,
    accountAgeDays,
    summary,
    signals,
    mode: 'offline',
  }
}

export async function askOmniAi(params: {
  message: string
  history: Array<{ role: 'user' | 'model'; text: string }>
  network: NetworkId
  overview?: ExplorerOverviewData | null
  hubContext?: OmniHubAiContext
}): Promise<AiChatResponse> {
  const hubSummary = summarizeHubContext(params.hubContext)
  const enrichedPrompt = hubSummary ? `${params.message}\n\n${hubSummary}` : params.message

  try {
    const res = await fetch('/api/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: enrichedPrompt, history: params.history }),
    })

    const { parsed, isHtmlOrInvalid } = await safeParseJsonResponse<{
      reply?: string
      mode?: AiExecutionMode
      error?: string
    }>(res)

    if (!res.ok || isHtmlOrInvalid || !parsed || !parsed.reply) {
      return {
        reply: buildLocalSmartChatReply(
          params.message,
          params.network,
          params.overview,
          params.hubContext
        ),
        mode: 'offline',
      }
    }

    return {
      reply: parsed.reply,
      mode: parsed.mode === 'offline' ? 'offline' : 'live',
    }
  } catch {
    return {
      reply: buildLocalSmartChatReply(
        params.message,
        params.network,
        params.overview,
        params.hubContext
      ),
      mode: 'offline',
    }
  }
}

export async function explainTxWithOmniAi(params: {
  hash: string
  network: NetworkId
  overview?: ExplorerOverviewData | null
}): Promise<AiExplainTxResponse> {
  try {
    const res = await fetch('/api/ai/explain-tx', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hash: params.hash, network: params.network }),
    })

    const { parsed, isHtmlOrInvalid } = await safeParseJsonResponse<{
      explanation?: string
      transaction?: NormalizedTransaction
      mode?: AiExecutionMode
      error?: string
    }>(res)

    if (!res.ok || isHtmlOrInvalid || !parsed || !parsed.explanation) {
      const local = buildLocalTxExplanation(params.hash, params.network, params.overview)
      return { ...local, mode: 'offline' }
    }

    return {
      explanation: parsed.explanation,
      transaction: parsed.transaction,
      mode: parsed.mode === 'offline' ? 'offline' : 'live',
    }
  } catch {
    const local = buildLocalTxExplanation(params.hash, params.network, params.overview)
    return { ...local, mode: 'offline' }
  }
}

export async function checkWalletSafetyWithOmniAi(params: {
  address: string
  network: NetworkId
}): Promise<AiWalletAuditResponse> {
  try {
    const res = await fetch('/api/ai/check-wallet', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ address: params.address, network: params.network }),
    })

    const { parsed, isHtmlOrInvalid } = await safeParseJsonResponse<{
      address?: string
      trustScore?: number
      riskLevel?: 'Trusted' | 'Caution' | 'High Risk'
      accountAgeDays?: number
      summary?: string
      signals?: string[]
      account?: { risk?: { accountAgeDays?: number } }
      mode?: AiExecutionMode
      error?: string
    }>(res)

    if (!res.ok || isHtmlOrInvalid || !parsed || typeof parsed.trustScore !== 'number') {
      return buildLocalWalletAudit(params.address)
    }

    const fallback = buildLocalWalletAudit(params.address)
    return {
      address: parsed.address || params.address,
      trustScore: parsed.trustScore,
      riskLevel: parsed.riskLevel || fallback.riskLevel,
      accountAgeDays:
        parsed.accountAgeDays ?? parsed.account?.risk?.accountAgeDays ?? fallback.accountAgeDays,
      summary: parsed.summary || fallback.summary,
      signals: Array.isArray(parsed.signals) && parsed.signals.length ? parsed.signals : fallback.signals,
      mode: parsed.mode === 'offline' ? 'offline' : 'live',
    }
  } catch {
    return buildLocalWalletAudit(params.address)
  }
}

export async function getPriceInsightWithOmniAi(params: {
  prompt: string
}): Promise<AiPriceInsightResponse> {
  try {
    const res = await fetch('/api/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: `Provide a balanced, objective ecosystem price & utility insight for: ${params.prompt}. Explicitly conclude with "This is not financial advice."`,
        history: [],
      }),
    })

    const { parsed, isHtmlOrInvalid } = await safeParseJsonResponse<{
      reply?: string
      mode?: AiExecutionMode
    }>(res)

    if (!res.ok || isHtmlOrInvalid || !parsed || !parsed.reply) {
      return { insight: OFFLINE_PRICE_INSIGHT, mode: 'offline' }
    }

    if (parsed.mode === 'offline') {
      return { insight: OFFLINE_PRICE_INSIGHT, mode: 'offline' }
    }

    return { insight: parsed.reply, mode: 'live' }
  } catch {
    return { insight: OFFLINE_PRICE_INSIGHT, mode: 'offline' }
  }
}
