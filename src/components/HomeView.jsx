import React from 'react';
import { ArrowRight, Zap, Disc, Square } from 'lucide-react';
import ServiceBadge from './ServiceBadge';
import { formatRupiah } from '../data/mockData';

export default function HomeView({ transactions, onSelectService, onViewAllHistory }) {
  const recentTransactions = transactions.slice(0, 3);

  return (
    <div className="space-y-8">
      {/* Welcome / Hero Section */}
      <section className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-[#18181B]">
          Selamat datang di BayarIn
        </h1>
        <p className="text-sm text-[#6B7280]">
          Bayar kebutuhan bulanan dengan praktis.
        </p>
      </section>

      {/* Payment Selection Section */}
      <section className="space-y-4">
        <div className="space-y-0.5">
          <h2 className="text-base font-semibold text-[#18181B]">
            Pilih pembayaran
          </h2>
          <p className="text-xs text-[#6B7280]">
            Layanan pembayaran yang tersedia
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* Card 1: Listrik PLN */}
          <button
            type="button"
            onClick={() => onSelectService('pln')}
            className="group flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-white p-5 text-left transition-all hover:border-[#059669]/50 hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-[#059669]/20"
          >
            <div>
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#B45309]">
                <Zap className="h-5 w-5" />
              </div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
                PLN
              </p>
              <h3 className="mt-1 text-base font-bold text-[#18181B]">
                Listrik
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#6B7280]">
                Beli token listrik atau bayar tagihan bulanan.
              </p>
            </div>
            <div className="mt-5 flex justify-end">
              <ArrowRight className="h-4 w-4 text-[#059669] transition-transform group-hover:translate-x-1" />
            </div>
          </button>

          {/* Card 2: Internet & Wi-Fi */}
          <button
            type="button"
            onClick={() => onSelectService('internet')}
            className="group flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-white p-5 text-left transition-all hover:border-[#059669]/50 hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-[#059669]/20"
          >
            <div>
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#059669]">
                <Disc className="h-5 w-5" />
              </div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
                INTERNET
              </p>
              <h3 className="mt-1 text-base font-bold text-[#18181B]">
                Internet &amp; Wi-Fi
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#6B7280]">
                Bayar tagihan internet rumah dengan mudah.
              </p>
            </div>
            <div className="mt-5 flex justify-end">
              <ArrowRight className="h-4 w-4 text-[#059669] transition-transform group-hover:translate-x-1" />
            </div>
          </button>

          {/* Card 3: E-Wallet */}
          <button
            type="button"
            onClick={() => onSelectService('ewallet')}
            className="group flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-white p-5 text-left transition-all hover:border-[#059669]/50 hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-[#059669]/20"
          >
            <div>
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-[#F3E8FF] text-[#7E22CE]">
                <div className="relative flex h-5 w-5 items-center justify-center rounded border-[1.75px] border-current">
                  <Square className="h-2 w-2 fill-current" />
                </div>
              </div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
                DOMPET DIGITAL
              </p>
              <h3 className="mt-1 text-base font-bold text-[#18181B]">
                E-Wallet
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#6B7280]">
                Isi saldo GoPay, OVO, DANA, dan lainnya.
              </p>
            </div>
            <div className="mt-5 flex justify-end">
              <ArrowRight className="h-4 w-4 text-[#059669] transition-transform group-hover:translate-x-1" />
            </div>
          </button>
        </div>
      </section>

      {/* Recent Transactions Section */}
      <section className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white">
        <div className="flex items-center justify-between px-6 py-5">
          <div>
            <h2 className="text-base font-bold text-[#18181B]">
              Transaksi terakhir
            </h2>
            <p className="mt-0.5 text-xs text-[#6B7280]">
              Ringkasan pembayaran terbaru
            </p>
          </div>
          <button
            type="button"
            onClick={onViewAllHistory}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#059669] transition-colors hover:text-[#047857]"
          >
            Lihat semua <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-y border-[#E5E7EB] bg-[#F9FAFB] text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                <th className="px-6 py-3">LAYANAN</th>
                <th className="px-6 py-3">TANGGAL</th>
                <th className="px-6 py-3">TOTAL</th>
                <th className="px-6 py-3">STATUS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB] text-sm">
              {recentTransactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-[#FAFAFA]">
                  <td className="px-6 py-4">
                    <div className="flex flex-col items-start gap-1">
                      <ServiceBadge category={tx.serviceCategory} />
                      <span className="text-xs text-[#6B7280]">
                        {tx.serviceTitle}
                      </span>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-xs text-[#4B5563]">
                    {tx.date}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-xs font-bold text-[#18181B]">
                    {formatRupiah(tx.total)}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#059669]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#059669]" />
                      {tx.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
