import React, { useState } from 'react';
import { ArrowLeft, Square } from 'lucide-react';
import {
  EWALLET_FEE,
  EWALLET_NOMINALS,
  EWALLET_PROVIDERS,
  formatRupiah,
} from '../data/mockData';

export default function EwalletPaymentView({ onBack, onProceed }) {
  const [provider, setProvider] = useState('GoPay');
  const [phone, setPhone] = useState('');
  const [selectedPreset, setSelectedPreset] = useState(10000);
  const [customAmount, setCustomAmount] = useState('');
  const [error, setError] = useState('');

  const parsedCustom = Number(customAmount.replace(/\D/g, ''));
  const activeAmount = customAmount ? parsedCustom : selectedPreset;
  const totalPayment = (activeAmount || 0) + EWALLET_FEE;

  const handleFillExample = () => {
    setPhone('081392707423');
    setError('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanedPhone = phone.trim();
    if (!cleanedPhone || cleanedPhone.length < 9) {
      setError('Masukkan nomor ponsel tujuan minimal 9 digit.');
      return;
    }
    if (!activeAmount || activeAmount < 10000) {
      setError('Nominal top up minimal Rp 10.000.');
      return;
    }

    setError('');
    onProceed({
      serviceCategory: 'E-Wallet',
      serviceTitle: `Top Up ${provider} ${formatRupiah(activeAmount)}`,
      detailLabel: `${provider} · ${cleanedPhone}`,
      customerNumber: cleanedPhone,
      nominal: activeAmount,
      fee: EWALLET_FEE,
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
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F3E8FF] text-[#7E22CE]">
            <div className="relative flex h-5 w-5 items-center justify-center rounded border-[1.75px] border-current">
              <Square className="h-2 w-2 fill-current" />
            </div>
          </div>
          <div>
            <h1 className="text-base font-bold text-[#18181B]">
              Top Up E-Wallet
            </h1>
            <p className="mt-0.5 text-xs text-[#6B7280]">
              Pilih dompet digital dan nominal isi saldo.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
          {/* Penyedia e-wallet */}
          <div>
            <label className="mb-2 block text-xs font-semibold text-[#18181B]">
              Penyedia e-wallet
            </label>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {EWALLET_PROVIDERS.map((item) => {
                const isSelected = provider === item;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setProvider(item)}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                      isSelected
                        ? 'border-[#059669] bg-[#ECFDF5] text-[#059669]'
                        : 'border-[#E5E7EB] bg-white text-[#374151] hover:border-[#D1D5DB]'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Nomor ponsel tujuan */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="ewallet-phone"
                className="text-xs font-semibold text-[#18181B]"
              >
                Nomor ponsel tujuan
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
              id="ewallet-phone"
              type="text"
              inputMode="tel"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value.replace(/\D/g, ''));
                if (error) setError('');
              }}
              placeholder="Contoh: 081234567890"
              className="w-full rounded-xl border border-[#D1D5DB] bg-white px-3.5 py-2.5 text-sm text-[#18181B] placeholder:text-[#9CA3AF] transition-colors focus:border-[#059669] focus:outline-none focus:ring-2 focus:ring-[#059669]/15"
            />
          </div>

          {/* Pilih nominal */}
          <div>
            <label className="mb-2 block text-xs font-semibold text-[#18181B]">
              Pilih nominal
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {EWALLET_NOMINALS.map((val) => {
                const isSelected = !customAmount && selectedPreset === val;
                return (
                  <button
                    key={val}
                    type="button"
                    onClick={() => {
                      setSelectedPreset(val);
                      setCustomAmount('');
                      if (error) setError('');
                    }}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                      isSelected
                        ? 'border-[#059669] bg-[#ECFDF5] text-[#059669]'
                        : 'border-[#E5E7EB] bg-white text-[#18181B] hover:border-[#D1D5DB]'
                    }`}
                  >
                    {formatRupiah(val)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Nominal lainnya */}
          <div>
            <label
              htmlFor="ewallet-custom"
              className="mb-1.5 block text-xs font-semibold text-[#18181B]"
            >
              Nominal lainnya
            </label>
            <input
              id="ewallet-custom"
              type="text"
              inputMode="numeric"
              value={customAmount}
              onChange={(e) => {
                setCustomAmount(e.target.value.replace(/\D/g, ''));
                if (error) setError('');
              }}
              placeholder="Minimal Rp 10.000"
              className="w-full rounded-xl border border-[#D1D5DB] bg-white px-3.5 py-2.5 text-sm text-[#18181B] placeholder:text-[#9CA3AF] transition-colors focus:border-[#059669] focus:outline-none focus:ring-2 focus:ring-[#059669]/15"
            />
          </div>

          {error && (
            <p className="text-xs font-medium text-red-600">{error}</p>
          )}
          </div>

          {/* Ringkasan top up */}
          <div className="flex flex-col justify-between space-y-4 lg:col-span-5">
          <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-5">
            <h2 className="text-xs font-bold text-[#18181B]">
              Ringkasan top up
            </h2>
            <div className="mt-3 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#6B7280]">Tujuan</span>
                <span className="font-semibold text-[#18181B]">
                  {phone ? `${provider} · ${phone}` : provider}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#6B7280]">Saldo masuk</span>
                <span className="font-semibold text-[#18181B]">
                  {formatRupiah(activeAmount || 0)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#6B7280]">Biaya layanan</span>
                <span className="font-semibold text-[#18181B]">
                  {formatRupiah(EWALLET_FEE)}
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
