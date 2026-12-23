import React, { useState } from 'react';
import { ArrowLeft, ChevronDown, Zap } from 'lucide-react';
import { PLN_FEE, PLN_NOMINALS, formatRupiah } from '../data/mockData';

export default function PlnPaymentView({ onBack, onProceed }) {
  const [paymentType, setPaymentType] = useState('prepaid');
  const [customerNumber, setCustomerNumber] = useState('');
  const [nominal, setNominal] = useState(100000);
  const [error, setError] = useState('');

  // Simulated postpaid bill amount based on customer number
  const postpaidBill = 247500;
  const baseAmount = paymentType === 'prepaid' ? nominal : postpaidBill;
  const totalPayment = baseAmount + PLN_FEE;

  const handleFillExample = () => {
    setCustomerNumber(paymentType === 'prepaid' ? '14235678901' : '53821904412');
    setError('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleaned = customerNumber.trim();
    if (!cleaned || cleaned.length < 6) {
      setError('Masukkan nomor meter / ID pelanggan minimal 6 digit.');
      return;
    }

    setError('');
    onProceed({
      serviceCategory: 'Listrik PLN',
      serviceTitle:
        paymentType === 'prepaid'
          ? 'Token Listrik PLN'
          : 'Tagihan Listrik PLN',
      detailLabel:
        paymentType === 'prepaid'
          ? `Token ${formatRupiah(nominal)} · ${cleaned}`
          : `Tagihan Pascabayar · ${cleaned}`,
      isPrepaidPln: paymentType === 'prepaid',
      customerNumber: cleaned,
      nominal: baseAmount,
      fee: PLN_FEE,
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
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#B45309]">
            <Zap className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-[#18181B]">
              Pembayaran Listrik PLN
            </h1>
            <p className="mt-0.5 text-xs text-[#6B7280]">
              Isi detail pelanggan untuk melanjutkan pembayaran.
            </p>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
          {/* Jenis pembayaran */}
          <div>
            <label
              htmlFor="pln-type"
              className="mb-1.5 block text-xs font-semibold text-[#18181B]"
            >
              Jenis pembayaran
            </label>
            <div className="relative">
              <select
                id="pln-type"
                value={paymentType}
                onChange={(e) => setPaymentType(e.target.value)}
                className="w-full appearance-none rounded-xl border border-[#D1D5DB] bg-white px-3.5 py-2.5 pr-10 text-sm text-[#18181B] transition-colors focus:border-[#059669] focus:outline-none focus:ring-2 focus:ring-[#059669]/15"
              >
                <option value="prepaid">Token listrik prabayar</option>
                <option value="postpaid">Tagihan listrik pascabayar</option>
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
            </div>
          </div>

          {/* Nomor meter / ID pelanggan */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="pln-customer"
                className="text-xs font-semibold text-[#18181B]"
              >
                Nomor meter / ID pelanggan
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
              id="pln-customer"
              type="text"
              inputMode="numeric"
              value={customerNumber}
              onChange={(e) => {
                setCustomerNumber(e.target.value.replace(/\D/g, ''));
                if (error) setError('');
              }}
              placeholder="Masukkan nomor pelanggan"
              className="w-full rounded-xl border border-[#D1D5DB] bg-white px-3.5 py-2.5 text-sm text-[#18181B] placeholder:text-[#9CA3AF] transition-colors focus:border-[#059669] focus:outline-none focus:ring-2 focus:ring-[#059669]/15"
            />
            {error && (
              <p className="mt-1.5 text-xs font-medium text-red-600">{error}</p>
            )}
          </div>

          {/* Nominal token */}
          {paymentType === 'prepaid' && (
            <div>
              <label
                htmlFor="pln-nominal"
                className="mb-1.5 block text-xs font-semibold text-[#18181B]"
              >
                Nominal token
              </label>
              <div className="relative">
                <select
                  id="pln-nominal"
                  value={nominal}
                  onChange={(e) => setNominal(Number(e.target.value))}
                  className="w-full appearance-none rounded-xl border border-[#D1D5DB] bg-white px-3.5 py-2.5 pr-10 text-sm text-[#18181B] transition-colors focus:border-[#059669] focus:outline-none focus:ring-2 focus:ring-[#059669]/15"
                >
                  {PLN_NOMINALS.map((val) => (
                    <option key={val} value={val}>
                      {formatRupiah(val)}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
              </div>
            </div>
          )}
          </div>

          {/* Ringkasan pembayaran */}
          <div className="flex flex-col justify-between space-y-4 lg:col-span-5">
          <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-5">
            <h2 className="text-xs font-bold text-[#18181B]">
              Ringkasan pembayaran
            </h2>
            <div className="mt-3 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#6B7280]">Jenis layanan</span>
                <span className="font-semibold text-[#18181B]">
                  {paymentType === 'prepaid'
                    ? 'Token listrik'
                    : 'Tagihan listrik'}
                </span>
              </div>
              {paymentType === 'postpaid' && (
                <div className="flex items-center justify-between">
                  <span className="text-[#6B7280]">Tagihan pemakaian</span>
                  <span className="font-semibold text-[#18181B]">
                    {formatRupiah(postpaidBill)}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-[#6B7280]">Biaya layanan</span>
                <span className="font-semibold text-[#18181B]">
                  {formatRupiah(PLN_FEE)}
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
