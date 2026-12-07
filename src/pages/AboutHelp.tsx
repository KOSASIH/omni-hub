import React, { useState } from 'react'
import {
  ChevronDown,
  Globe,
  HelpCircle,
  Mail,
  MessageSquare,
  Send,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react'
import { useOmni } from '../context/OmniContext'
import { TRANSLATIONS } from '../data/i18n'

interface FaqItem {
  id: string
  question: string
  answer: string
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'escrow',
    question: 'How does Escrow work?',
    answer:
      'Saat pembeli checkout di OMNI Market atau QR Pay, dana Pi dikunci aman di Smart Escrow Vault (status: Escrow Funded). Penjual mengirim barang (Seller Shipped), pembeli konfirmasi diterima (Buyer Confirmed), lalu dana dilepas otomatis. Jika ada masalah, klik Open Dispute untuk membekukan dana.',
  },
  {
    id: 'rewards',
    question: 'How to Claim Rewards?',
    answer:
      'Buka halaman Rewards & Quest di sidebar. Cek Daily Login Streak (0.5 Pi) dan quest yang berstatus DONE seperti Complete First Escrow (2 Pi) atau Become Top Seller (5 Pi), lalu klik Claim Reward untuk langsung menambah saldo ke OMNI Bank Anda.',
  },
  {
    id: 'stake',
    question: 'How to Stake?',
    answer:
      'Masuk ke Staking Vault di bawah menu Bank. Pilih paket lockup: 1 Bulan (5.0% APY), 6 Bulan (9.8% APY), atau 12 Bulan (14.2% APY), atur jumlah Pi dengan slider, lalu klik Stake Pi. Selama masa lockup aktif, tombol Unstake terkunci demi keamanan yield.',
  },
  {
    id: 'kyc',
    question: 'How to Verify KYC?',
    answer:
      'Buka halaman KYC Verification di bawah bagian Profile. Selesaikan 3 langkah verifikasi (ID Card Upload, Face Verification, dan Link Pi Wallet) atau klik Verify Now untuk mendapatkan centang biru VERIFIED, Trust Score tinggi, dan limit harian 5,000 Pi.',
  },
  {
    id: 'qrpay',
    question: 'How to use QR Pay?',
    answer:
      'Buka OMNI Pay QR untuk menerima atau membayar Pi. Anda dapat membagikan My QR Code milik @kosasih, memindai QR merchant via kamera, menggunakan Simulate Scan (Demo), atau memasukkan Payment URI / @username secara manual—semua pembayaran dilindungi OMNI Escrow.',
  },
]

export const AboutHelp: React.FC = () => {
  const { settings, session, notify } = useOmni()
  const t = TRANSLATIONS[settings.language]
  const [openFaqId, setOpenFaqId] = useState<string | null>('escrow')
  const [supportOpen, setSupportOpen] = useState(false)
  const [supportCategory, setSupportCategory] = useState('Escrow & Order')
  const [supportMessage, setSupportMessage] = useState('')
  const [submittedTickets, setSubmittedTickets] = useState<
    Array<{ id: string; category: string; message: string; time: string }>
  >([])

  const handleSubmitTicket = (e: React.FormEvent) => {
    e.preventDefault()
    if (!supportMessage.trim()) return
    const ticketId = `SUP-${Math.floor(1000 + Math.random() * 9000)}`
    setSubmittedTickets((prev) => [
      {
        id: ticketId,
        category: supportCategory,
        message: supportMessage.trim(),
        time: 'Just now',
      },
      ...prev,
    ])
    setSupportMessage('')
    setSupportOpen(false)
    notify(`Support ticket ${ticketId} sent to support@omnihub.pi!`)
  }

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header Hero */}
      <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#22d3ee]">
            <HelpCircle className="h-4 w-4" />
            <span>Help Center &amp; Community Information</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            About OMNI HUB
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            One Hub for All — Explorer, Bank, Staking Vault, Market Escrow, OMNI AI, P2P Lending,
            KYC Pioneer ID, and Global Pioneer Community.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setSupportOpen(true)}
          className="h-11 px-5 rounded-xl text-xs font-semibold text-white omni-gradient-bg flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
        >
          <MessageSquare className="h-4 w-4" />
          <span>Contact Support</span>
        </button>
      </section>

      {/* Core Metadata Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-5 space-y-1">
          <p className="text-xs text-slate-500">App Version</p>
          <p className="font-display text-xl font-bold text-[#a855f7] tabular-nums">v6.0 Final</p>
          <p className="text-xs text-slate-500">Production Polish Build</p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-5 space-y-1">
          <p className="text-xs text-slate-500">Built By</p>
          <p className="font-display text-xl font-bold text-slate-900 dark:text-white">Kosasih</p>
          <p className="text-xs text-slate-500">Bandung, Indonesia</p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-5 space-y-1">
          <p className="text-xs text-slate-500">Total Users</p>
          <p className="font-display text-xl font-bold text-[#22d3ee] tabular-nums flex items-center gap-2">
            <Users className="h-5 w-5" />
            19,707 Online
          </p>
          <p className="text-xs text-slate-500">Across 4 Global Chat Rooms</p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-5 space-y-1">
          <p className="text-xs text-slate-500">Official Contact</p>
          <p className="font-mono text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5 break-all">
            <Mail className="h-4 w-4 text-emerald-400 shrink-0" />
            support@omnihub.pi
          </p>
          <p className="text-xs text-slate-500">24/7 Pioneer Escrow Desk</p>
        </div>
      </section>

      {/* Social Channels & Submitted Tickets */}
      <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Globe className="h-4 w-4 text-[#22d3ee]" />
            <span>Community Social Channels</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Ikuti update ekosistem OMNI HUB &amp; node validator di komunitas resmi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {[
            { name: 'Twitter/X', handle: '@OmniHubPi' },
            { name: 'Telegram', handle: 't.me/OmniHubPioneers' },
            { name: 'Facebook', handle: 'fb.com/OmniHubCommunity' },
          ].map((social) => (
            <button
              key={social.name}
              type="button"
              onClick={() => notify(`Copied ${social.name} community link: ${social.handle}`, 'info')}
              className="h-9 px-3.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-200 hover:border-[#22d3ee]/50 cursor-pointer"
            >
              {social.name}
            </button>
          ))}
        </div>
      </section>

      {/* FAQ Accordion */}
      <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-4">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Frequently Asked Questions (FAQ)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Klik pertanyaan di bawah untuk melihat panduan cepat penggunaan OMNI HUB.
          </p>
        </div>

        <div className="space-y-2.5">
          {FAQ_ITEMS.map((item) => {
            const expanded = openFaqId === item.id
            return (
              <div
                key={item.id}
                className="rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqId(expanded ? null : item.id)}
                  aria-expanded={expanded}
                  className="w-full px-4 py-3.5 flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <span className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                    {item.question}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-[#22d3ee] shrink-0 transition-transform ${
                      expanded ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {expanded && (
                  <div className="px-4 pb-4 pt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-200 dark:border-white/5">
                    {item.answer}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </section>

      {/* Recent Support Tickets (if any submitted) */}
      {submittedTickets.length > 0 && (
        <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-3">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Your Support Tickets
          </h2>
          {submittedTickets.map((ticket) => (
            <div
              key={ticket.id}
              className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div>
                <p className="text-xs font-bold text-[#22d3ee]">
                  {ticket.id} · {ticket.category}
                </p>
                <p className="text-sm text-slate-700 dark:text-slate-300 mt-0.5">
                  {ticket.message}
                </p>
              </div>
              <span className="text-[11px] font-semibold text-emerald-500 shrink-0">
                OPEN · {ticket.time}
              </span>
            </div>
          ))}
        </section>
      )}

      {/* Legal Disclaimer */}
      <section className="rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 flex items-start gap-3">
        <ShieldCheck className="h-5 w-5 text-[#22d3ee] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
            Community Notice &amp; Legal Disclaimer
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            {t.disclaimer}
          </p>
        </div>
      </section>

      {/* Contact Support Modal */}
      {supportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#16161f] border border-slate-200 dark:border-white/10 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Contact Support
                </h3>
                <p className="text-xs text-slate-500">
                  From: {session.username} · To: support@omnihub.pi
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSupportOpen(false)}
                aria-label="Close support modal"
                className="p-2 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitTicket} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Topic</label>
                <select
                  value={supportCategory}
                  onChange={(e) => setSupportCategory(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-[#a855f7]"
                >
                  <option value="Escrow & Order">Escrow &amp; Order</option>
                  <option value="KYC & Pioneer ID">KYC &amp; Pioneer ID</option>
                  <option value="OMNI Pay QR">OMNI Pay QR</option>
                  <option value="Staking & Bank">Staking &amp; Bank</option>
                  <option value="General Inquiry">General Inquiry</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">
                  Describe Your Question
                </label>
                <textarea
                  rows={4}
                  required
                  value={supportMessage}
                  onChange={(e) => setSupportMessage(e.target.value)}
                  placeholder="Tuliskan detail kendala atau pertanyaan Anda..."
                  className="w-full p-3 rounded-xl text-sm bg-slate-50 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-[#a855f7]"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSupportOpen(false)}
                  className="h-10 px-4 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-[#0f0f19] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-10 px-5 rounded-xl text-xs font-semibold text-white omni-gradient-bg flex items-center gap-2 cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Send Message</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default AboutHelp
