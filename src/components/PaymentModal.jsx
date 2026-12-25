import React, { useEffect, useState } from 'react';
import { CheckCircle2, Copy, Check, Loader2, X } from 'lucide-react';
import { PAYMENT_METHODS, formatRupiah } from '../data/mockData';

function SimulatedQrCode() {
  // 21x21 deterministic simulated QR matrix matching the visual style
  const size = 21;
  const cells = [];

  const isFinder = (r, c, top, left) => {
    const dr = r - top;
    const dc = c - left;
    if (dr < 0 || dr >= 7 || dc < 0 || dc >= 7) return null;
    if (dr === 0 || dr === 6 || dc === 0 || dc === 6) return true;
    if (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4) return true;
    return false;
  };

  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const f1 = isFinder(r, c, 0, 0);
      const f2 = isFinder(r, c, 0, size - 7);
      const f3 = isFinder(r, c, size - 7, 0);

      let filled = false;
      if (f1 !== null) filled = f1;
      else if (f2 !== null) filled = f2;
      else if (f3 !== null) filled = f3;
      else if (r >= 8 && r <= 12 && c >= 8 && c <= 12) {
        filled = r === 8 || r === 12 || c === 8 || c === 12;
      } else {
        filled = (r + c) % 2 === 0;
      }

      if (filled) {
        cells.push(<rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#18181B" />);
      }
    }
  }

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="h-44 w-44"
      shapeRendering="crispEdges"
      aria-label="Kode QR simulasi pembayaran"
    >
      <rect width={size} height={size} fill="#FFFFFF" />
      {cells}
    </svg>
  );
}

export default function PaymentModal({
  checkoutData,
  onClose,
  onPaymentCompleted,
  onViewHistory,
  onViewReceipt,
}) {
  const [step, setStep] = useState('method'); // 'method' | 'instruction' | 'processing' | 'success'
  const [selectedMethodId, setSelectedMethodId] = useState('qris');
  const [secondsLeft, setSecondsLeft] = useState(15 * 60);
  const [copied, setCopied] = useState(false);
  const [isCreatingOrder, setIsCreatingOrder] = useState(false);
  const [error, setError] = useState('');
  const [orderInfo, setOrderInfo] = useState(null);
  const [paymentInfo, setPaymentInfo] = useState(null);
  const [completedTx, setCompletedTx] = useState(null);
  const [eventLogs, setEventLogs] = useState([]);
  const [proofDataUrl, setProofDataUrl] = useState('');
  const [proofName, setProofName] = useState('');
  const [proofError, setProofError] = useState('');

  const selectedMethod =
    PAYMENT_METHODS.find((m) => m.id === selectedMethodId) || PAYMENT_METHODS[0];

  useEffect(() => {
    if (step !== 'instruction') return undefined;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [step]);

  const formatCountdown = (totalSec) => {
    const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
    const secs = String(totalSec % 60).padStart(2, '0');
    return `${mins}:${secs}`;
  };

  const handleCopy = (text) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  // Step 1 -> Step 2: Create order in Order Service (:3001) + Charge in Payment Service (:3002)
  const handleCreateOrder = async () => {
    setError('');
    setIsCreatingOrder(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...checkoutData,
          method: selectedMethod.name,
          methodId: selectedMethod.id,
        }),
      });
      const rawText = await res.text();
      let data = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        throw new Error(
          `Respons server tidak valid (HTTP ${res.status}). Pastikan Order Service (:3001) dan Payment Service (:3002) berjalan via 'npm run dev'.`
        );
      }
      if (!res.ok) {
        throw new Error(data.error || `Gagal membuat order ke server (HTTP ${res.status})`);
      }
      if (!data.order || !data.payment) {
        throw new Error(
          "Order Service (:3001) tidak merespons dengan lengkap. Pastikan semua service berjalan via 'npm run dev'."
        );
      }
      setOrderInfo(data.order);
      setPaymentInfo(data.payment);
      setSecondsLeft(15 * 60);
      setStep('instruction');
    } catch (err) {
      setError(err.message || 'Gagal menghubungi Order Service (:3001)');
    } finally {
      setIsCreatingOrder(false);
    }
  };

  const MAX_PROOF_BYTES = 3 * 1024 * 1024;

  const handleProofChange = (e) => {
    const file = e.target.files?.[0];
    setProofError('');
    if (!file) {
      setProofDataUrl('');
      setProofName('');
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setProofError('Format bukti pembayaran harus JPG, PNG, atau WEBP.');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_PROOF_BYTES) {
      setProofError('Ukuran bukti pembayaran maksimal 3 MB.');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setProofDataUrl(String(reader.result || ''));
      setProofName(file.name);
    };
    reader.onerror = () => setProofError('Gagal membaca file bukti pembayaran.');
    reader.readAsDataURL(file);
  };

  const handleRemoveProof = () => {
    setProofDataUrl('');
    setProofName('');
    setProofError('');
  };

  // Step 2 -> Step 3: Trigger Payment Service (:3002) simulate-pay -> async webhook -> PPOB (:3003)
  const handleSimulatePay = async () => {
    if (!orderInfo) return;
    setError('');
    setStep('processing');

    try {
      // Unggah bukti pembayaran dulu bila pengguna melampirkannya (opsional)
      if (proofDataUrl) {
        const proofRes = await fetch(
          `/api/orders/${encodeURIComponent(orderInfo.id)}/proof`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ proofDataUrl }),
          }
        );
        if (!proofRes.ok) {
          const proofErr = await proofRes.json().catch(() => ({}));
          throw new Error(proofErr.error || 'Gagal mengunggah bukti pembayaran');
        }
      }

      const payRes = await fetch('/payment-api/v1/simulate-pay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: orderInfo.id,
          sendDuplicate: true,
        }),
      });

      if (!payRes.ok) {
        throw new Error('Gagal mengirim simulasi pembayaran ke Payment Service');
      }

      // Poll Order Service until async webhook + PPOB fulfillment finishes
      let resolved = null;
      let resolvedLogs = [];
      for (let attempt = 0; attempt < 20; attempt += 1) {
        await new Promise((r) => setTimeout(r, 350));
        const checkRes = await fetch(`/api/transactions/${orderInfo.id}`);
        if (checkRes.ok) {
          const checkData = await checkRes.json();
          if (checkData.transaction?.status === 'Berhasil') {
            resolved = checkData.transaction;
            resolvedLogs = checkData.logs || [];
            break;
          }
        }
      }

      if (!resolved) {
        throw new Error('Waktu tunggu konfirmasi webhook habis. Cek status di Riwayat.');
      }

      setCompletedTx(resolved);
      setEventLogs(resolvedLogs);
      if (onPaymentCompleted) await onPaymentCompleted();
      setStep('success');
    } catch (err) {
      setError(err.message);
      setStep('instruction');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]">
      <div className="relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white shadow-xl">
        {/* Modal Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E5E7EB] bg-white px-6 py-4">
          <h2 className="text-base font-bold text-[#18181B]">
            {step === 'method' && 'Pilih metode pembayaran'}
            {step === 'instruction' && 'Instruksi pembayaran'}
            {step === 'processing' && 'Memproses transaksi'}
            {step === 'success' && 'Pembayaran berhasil'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F3F4F6] text-[#4B5563] transition-colors hover:bg-[#E5E7EB] hover:text-[#18181B]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6">
          {/* Step 1: Select Payment Method */}
          {step === 'method' && (
            <div className="space-y-5">
              {/* Summary Banner */}
              <div className="flex items-start justify-between rounded-xl bg-[#ECFDF5] p-4">
                <div>
                  <p className="text-xs text-[#6B7280]">Total pembayaran</p>
                  <p className="mt-0.5 text-xl font-bold text-[#059669]">
                    {formatRupiah(checkoutData.total)}
                  </p>
                </div>
                <span className="text-xs font-medium text-[#6B7280]">
                  Menunggu metode
                </span>
              </div>

              {/* Payment Method Radio List */}
              <div>
                <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                  METODE PEMBAYARAN
                </p>
                <div className="space-y-2.5">
                  {PAYMENT_METHODS.map((method) => {
                    const isSelected = selectedMethodId === method.id;
                    return (
                      <button
                        key={method.id}
                        type="button"
                        onClick={() => setSelectedMethodId(method.id)}
                        className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition-colors ${
                          isSelected
                            ? 'border-[#059669] bg-[#ECFDF5]/40'
                            : 'border-[#E5E7EB] bg-white hover:border-[#D1D5DB]'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                              isSelected
                                ? 'border-[#059669]'
                                : 'border-[#D1D5DB]'
                            }`}
                          >
                            {isSelected && (
                              <span className="h-2 w-2 rounded-full bg-[#059669]" />
                            )}
                          </span>
                          <div>
                            <p className="text-xs font-bold text-[#18181B]">
                              {method.name}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#6B7280]">
                              {method.subtitle}
                            </p>
                          </div>
                        </div>

                        <span className="rounded-md bg-[#F3F4F6] px-2 py-0.5 text-[10px] font-bold tracking-wide text-[#6B7280]">
                          {method.badge}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {error && (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
                  {error}
                </p>
              )}

              <p className="text-center text-[11px] text-[#9CA3AF]">
                Simulasi pembayaran terdistribusi—Order, Payment Gateway, dan PPOB berjalan terpisah.
              </p>

              <button
                type="button"
                disabled={isCreatingOrder}
                onClick={handleCreateOrder}
                className="w-full rounded-xl bg-[#059669] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#047857] disabled:opacity-60"
              >
                {isCreatingOrder ? 'Membuat order...' : 'Lanjutkan'}
              </button>
            </div>
          )}

          {/* Step 2: Payment Instruction */}
          {step === 'instruction' && orderInfo && (
            <div className="space-y-5">
              {/* Summary Banner */}
              <div className="flex items-start justify-between rounded-xl bg-[#ECFDF5] p-4">
                <div>
                  <p className="text-xs text-[#6B7280]">Total pembayaran</p>
                  <p className="mt-0.5 text-xl font-bold text-[#059669]">
                    {formatRupiah(checkoutData.total)}
                  </p>
                </div>
                <span className="text-xs font-medium text-[#6B7280]">
                  {orderInfo.invoiceId}
                </span>
              </div>

              {/* QRIS / VA / E-Wallet Visual Box */}
              {selectedMethod.type === 'qris' ? (
                <div className="flex flex-col items-center">
                  <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-2xs">
                    <SimulatedQrCode />
                  </div>
                  <p className="mt-4 text-center text-xs text-[#374151]">
                    Buka aplikasi pembayaran, pilih Scan QR, lalu pindai kode di atas.
                  </p>
                </div>
              ) : selectedMethod.type === 'va' ? (
                <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4 text-center">
                  <p className="text-xs text-[#6B7280]">
                    Nomor {selectedMethod.name}
                  </p>
                  <div className="mt-2 flex items-center justify-center gap-2">
                    <span className="font-mono text-lg font-bold tracking-wider text-[#18181B]">
                      {paymentInfo?.vaNumber}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(paymentInfo?.vaNumber || '')}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#D1D5DB] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#374151] hover:bg-[#F3F4F6]"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#059669]" />
                          Disalin
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Salin
                        </>
                      )}
                    </button>
                  </div>
                  <p className="mt-3 text-xs text-[#4B5563]">
                    {selectedMethod.subtitle} menggunakan nomor Virtual Account di atas.
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-5 text-center">
                  <span className="inline-block rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-bold text-[#059669]">
                    {selectedMethod.name}
                  </span>
                  <p className="mt-3 text-xs text-[#374151]">
                    Konfirmasi pembayaran melalui aplikasi{' '}
                    <span className="font-semibold">{selectedMethod.name}</span>{' '}
                    dengan nominal{' '}
                    <span className="font-semibold">
                      {formatRupiah(checkoutData.total)}
                    </span>
                    .
                  </p>
                </div>
              )}

              {/* Bukti pembayaran (opsional) */}
              <div className="rounded-xl border border-dashed border-[#D1D5DB] bg-[#F9FAFB] p-4">
                <p className="text-xs font-semibold text-[#18181B]">
                  Bukti pembayaran{' '}
                  <span className="font-normal text-[#6B7280]">(opsional)</span>
                </p>
                <p className="mt-0.5 text-[11px] text-[#6B7280]">
                  Lampirkan foto atau screenshot bukti transfer bila ada. Format
                  JPG, PNG, atau WEBP, maks. 3 MB.
                </p>
                <input
                  id="payment-proof"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleProofChange}
                  className="mt-2.5 block w-full cursor-pointer text-[11px] text-[#6B7280] file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-[#ECFDF5] file:px-3 file:py-1.5 file:text-[11px] file:font-semibold file:text-[#059669] hover:file:bg-[#DCFCE7]"
                />
                {proofError && (
                  <p className="mt-2 text-[11px] font-medium text-red-600">
                    {proofError}
                  </p>
                )}
                {proofDataUrl && (
                  <div className="mt-3 flex items-start gap-3">
                    <img
                      src={proofDataUrl}
                      alt="Pratinjau bukti pembayaran"
                      className="max-h-36 rounded-lg border border-[#E5E7EB] object-contain"
                    />
                    <div className="min-w-0 text-[11px] text-[#6B7280]">
                      <p className="truncate font-semibold text-[#18181B]">
                        {proofName || 'Bukti pembayaran'}
                      </p>
                      <button
                        type="button"
                        onClick={handleRemoveProof}
                        className="mt-1 font-semibold text-red-600 hover:text-red-700"
                      >
                        Hapus bukti
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {error && (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
                  {error}
                </p>
              )}

              <div className="space-y-1.5 text-center">
                <p className="text-xs font-semibold text-[#9A6B16]">
                  Batas pembayaran {formatCountdown(secondsLeft)} menit
                </p>
                <p className="text-[11px] text-[#9CA3AF]">
                  Simulasi pembayaran—tidak ada transaksi atau pemindahan dana sungguhan.
                </p>
              </div>

              <button
                type="button"
                onClick={handleSimulatePay}
                className="w-full rounded-xl bg-[#059669] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#047857]"
              >
                Saya sudah membayar
              </button>
            </div>
          )}

          {/* Processing Async Webhook & PPOB */}
          {step === 'processing' && (
            <div className="flex flex-col items-center space-y-4 py-8 text-center">
              <Loader2 className="h-10 w-10 animate-spin text-[#059669]" />
              <div>
                <h3 className="text-sm font-bold text-[#18181B]">
                  Memverifikasi Pembayaran...
                </h3>
                <p className="mt-1 text-xs text-[#6B7280]">
                  Payment Service mengirim webhook ke Order Service, lalu menerbitkan layanan ke PPOB Service.
                </p>
              </div>
            </div>
          )}

          {/* Step 3: Success Receipt */}
          {step === 'success' && completedTx && (
            <div className="space-y-5 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#DCFCE7] text-[#059669]">
                <CheckCircle2 className="h-7 w-7" />
              </div>

              <div>
                <h3 className="text-base font-bold text-[#18181B]">
                  Transaksi Berhasil
                </h3>
                <p className="mt-1 text-xs text-[#6B7280]">
                  {completedTx.serviceTitle} ({checkoutData.detailLabel})
                </p>
              </div>

              {completedTx.plnToken && (
                <div className="rounded-xl border border-[#059669]/30 bg-[#ECFDF5] p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#047857]">
                    Nomor Token Listrik (Stroom)
                  </p>
                  <div className="mt-1.5 flex items-center justify-center gap-2">
                    <span className="font-mono text-base font-bold tracking-wider text-[#18181B]">
                      {completedTx.plnToken}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(completedTx.plnToken)}
                      className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 text-[11px] font-semibold text-[#059669] shadow-2xs"
                    >
                      {copied ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copied ? 'Disalin' : 'Salin'}
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-2 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4 text-left text-xs">
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Nomor transaksi</span>
                  <span className="font-semibold text-[#18181B]">
                    {completedTx.id}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Referensi PPOB</span>
                  <span className="font-semibold text-[#18181B]">
                    {completedTx.ppobRef || '-'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Metode pembayaran</span>
                  <span className="font-semibold text-[#18181B]">
                    {completedTx.method}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Total dibayar</span>
                  <span className="font-bold text-[#059669]">
                    {formatRupiah(completedTx.total)}
                  </span>
                </div>
              </div>

              {eventLogs.length > 0 && (
                <div className="rounded-xl border border-[#E5E7EB] bg-white p-3.5 text-left">
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                    Jejak Komunikasi Terdistribusi
                  </p>
                  <ul className="space-y-1.5 text-[11px] text-[#374151]">
                    {eventLogs.map((log) => (
                      <li key={log.id} className="flex items-start gap-2">
                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#059669]" />
                        <span>
                          <span className="font-semibold text-[#18181B]">
                            [{log.source}]
                          </span>{' '}
                          {log.note}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {onViewReceipt && (
                <button
                  type="button"
                  onClick={() => onViewReceipt(completedTx)}
                  className="w-full rounded-xl border border-[#059669]/40 bg-[#ECFDF5] px-4 py-2.5 text-xs font-semibold text-[#059669] transition-colors hover:bg-[#DCFCE7]"
                >
                  Lihat Struk Digital
                </button>
              )}

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-[#D1D5DB] bg-white px-4 py-2.5 text-xs font-semibold text-[#374151] transition-colors hover:bg-[#F9FAFB]"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  onClick={onViewHistory}
                  className="rounded-xl bg-[#059669] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#047857]"
                >
                  Lihat Riwayat
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
