import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import ServiceBadge from './ServiceBadge';
import { formatRupiah } from '../data/mockData';

const FILTER_OPTIONS = [
  'Semua layanan',
  'Listrik PLN',
  'Internet & Wi-Fi',
  'E-Wallet',
];

export default function HistoryView({ transactions }) {
  const [filter, setFilter] = useState('Semua layanan');

  const filteredTransactions =
    filter === 'Semua layanan'
      ? transactions
      : transactions.filter((tx) => tx.serviceCategory === filter);

  return (
    <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white">
      {/* Card Header */}
      <div className="flex flex-col gap-3 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-base font-bold text-[#18181B]">
            Riwayat transaksi
          </h1>
          <p className="mt-0.5 text-xs text-[#6B7280]">
            Daftar pembayaran terbaru
          </p>
        </div>

        <div className="relative w-full sm:w-48">
          <select
            aria-label="Filter layanan"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="w-full appearance-none rounded-xl border border-[#D1D5DB] bg-white px-3.5 py-2 pr-9 text-xs font-medium text-[#18181B] transition-colors focus:border-[#059669] focus:outline-none focus:ring-2 focus:ring-[#059669]/15"
          >
            {FILTER_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-y border-[#E5E7EB] bg-[#F9FAFB] text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
              <th className="px-6 py-3">NOMOR TRANSAKSI</th>
              <th className="px-6 py-3">LAYANAN</th>
              <th className="px-6 py-3">TANGGAL</th>
              <th className="px-6 py-3">METODE</th>
              <th className="px-6 py-3">TOTAL</th>
              <th className="px-6 py-3">STATUS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB] text-sm">
            {filteredTransactions.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-6 py-10 text-center text-xs text-[#6B7280]"
                >
                  Belum ada transaksi untuk kategori ini.
                </td>
              </tr>
            ) : (
              filteredTransactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-[#FAFAFA]">
                  <td className="whitespace-nowrap px-6 py-4 text-xs font-medium text-[#374151]">
                    {tx.id}
                  </td>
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
                  <td className="whitespace-nowrap px-6 py-4 text-xs text-[#374151]">
                    {tx.method}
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
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
