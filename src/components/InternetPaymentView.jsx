import React, { useState } from 'react';
import { ArrowLeft, ChevronDown, Disc } from 'lucide-react';
import {
  INTERNET_FEE,
  INTERNET_PROVIDERS,
  formatRupiah,
} from '../data/mockData';

export default function InternetPaymentView({ onBack, onProceed }) {
  const [providerId, setProviderId] = useState('indihome');
  const [customerId, setCustomerId] = useState('');
  const [error, setError] = useState('');

  const selectedProvider =
    INTERNET_PROVIDERS.find((p) => p.id === providerId) ||
    INTERNET_PROVIDERS[0];

  const cleanedId = customerId.trim();
  const suffix = cleanedId.length >= 4 ? cleanedId.slice(-4) : cleanedId || '----';
  const totalPayment = selectedProvider.baseBill + INTERNET_FEE;

  const handleFillExample = () => {
    setCustomerId('9076518');
    setError('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!cleanedId || cleanedId.length < 5) {
      setError('Masukkan ID pelanggan internet minimal 5 digit.');
      return;
    }

    setError('');
    onProceed({
      serviceCategory: 'Internet & Wi-Fi',
      serviceTitle: `Tagihan Wi-Fi ${selectedProvider.name}`,
      detailLabel: `${selectedProvider.name} · ID ${cleanedId}`,
      customerNumber: cleanedId,
      nominal: selectedProvider.baseBill,
      fee: INTERNET_FEE,
      total: totalPayment,
    });
  };

  return (
    <div className="w-full">
      <button
        type="button"
        onClick={onBack}
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#6B7280] transition-colors hover:text-[#18181B]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Kembali ke Beranda
      </button>

      <div className="w-full rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-2xs sm:p-8">
        {/* Card Header */}
        <div className="flex items-start gap-3.5 border-b border-[#E5E7EB] pb-5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#059669]">
            <Disc className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-[#18181B]">
              Internet &amp; Wi-Fi
            </h1>
            <p className="mt-0.5 text-xs text-[#6B7280]">
              Masukkan nomor pelanggan internet Anda.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
          {/* Two-Column Inputs */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Penyedia layanan */}
            <div>
              <label
                htmlFor="isp-provider"
                className="mb-1.5 block text-xs font-semibold text-[#18181B]"
              >
                Penyedia layanan
              </label>
              <div className="relative">
                <select
                  id="isp-provider"
                  value={providerId}
                  onChange={(e) => setProviderId(e.target.value)}
                  className="w-full appearance-none rounded-xl border border-[#D1D5DB] bg-white px-3.5 py-2.5 pr-10 text-sm text-[#18181B] transition-colors focus:border-[#059669] focus:outline-none focus:ring-2 focus:ring-[#059669]/15"
                >
                  {INTERNET_PROVIDERS.map((provider) => (
                    <option key={provider.id} value={provider.id}>
                      {provider.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
              </div>
            </div>

            {/* ID pelanggan */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="isp-customer"
                  className="text-xs font-semibold text-[#18181B]"
                >
                  ID pelanggan
                </label>
                <button
                  type="button"
                  onClick={handleFillExample}
                  className="rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-semibold text-[#059669] transition-colors hover:bg-[#BBF7D0]"
                >
                  Isi contoh
                </button>
              </div>
              <input
                id="isp-customer"
                type="text"
                inputMode="numeric"
                value={customerId}
                onChange={(e) => {
                  setCustomerId(e.target.value.replace(/\D/g, ''));
                  if (error) setError('');
                }}
                placeholder="Masukkan ID pelanggan"
                className="w-full rounded-xl border border-[#D1D5DB] bg-white px-3.5 py-2.5 text-sm text-[#18181B] placeholder:text-[#9CA3AF] transition-colors focus:border-[#059669] focus:outline-none focus:ring-2 focus:ring-[#059669]/15"
              />
            </div>
          </div>

          {error && (
            <p className="text-xs font-medium text-red-600">{error}</p>
          )}
          </div>

          {/* Billing Summary Card */}
          <div className="flex flex-col justify-between space-y-4 lg:col-span-5">
          <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-5">
            <h2 className="text-xs font-bold text-[#18181B]">
              Ringkasan tagihan
            </h2>
            <div className="mt-3 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#6B7280]">Nama pelanggan</span>
                <span className="font-semibold text-[#18181B]">
                  {cleanedId ? `Pelanggan ${suffix}` : '-'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#6B7280]">Periode tagihan</span>
                <span className="font-semibold text-[#18181B]">
                  November 2026
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#6B7280]">Biaya layanan</span>
                <span className="font-semibold text-[#18181B]">
                  {formatRupiah(INTERNET_FEE)}
                </span>
              </div>
            </div>

            <div className="my-3 border-t border-[#E5E7EB]" />

            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#18181B]">
                Total pembayaran
              </span>
              <span className="text-sm font-bold text-[#059669]">
                {formatRupiah(totalPayment)}
              </span>
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-[#059669] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#047857] focus:outline-none focus:ring-2 focus:ring-[#059669]/30"
          >
            Lanjutkan pembayaran
          </button>
          </div>
        </form>
      </div>
    </div>
  );
}
