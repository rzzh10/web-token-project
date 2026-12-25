import React, { useEffect, useState } from 'react';
import { Check, Copy, Printer, X } from 'lucide-react';
import ServiceBadge from './ServiceBadge';
import { formatRupiah } from '../data/mockData';

const STATUS_STYLES = {
  Berhasil: 'bg-[#DCFCE7] text-[#047857]',
  Dibayar: 'bg-[#DBEAFE] text-[#1D4ED8]',
  Pending: 'bg-[#FEF3C7] text-[#92400E]',
  Gagal: 'bg-[#FEE2E2] text-[#B91C1C]',
};

function DetailRow({ label, value, mono = false }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="shrink-0 text-[#6B7280]">{label}</span>
      <span
        className={`text-right font-semibold text-[#18181B] ${
          mono ? 'font-mono text-[11px]' : ''
        }`}
      >
        {value}
      </span>
    </div>
  );
}

export default function ReceiptModal({ transaction, onClose }) {
  const [tx, setTx] = useState(transaction);
  const [logs, setLogs] = useState([]);
  const [copied, setCopied] = useState(false);

  // Ambil detail terbaru + jejak webhook dari Order Service (fallback ke data lokal)
  useEffect(() => {
    setTx(transaction);
    setLogs([]);
    let active = true;

    (async () => {
      try {
        const res = await fetch(
          `/api/transactions/${encodeURIComponent(transaction.id)}`
        );
        if (!res.ok) return;
        const data = await res.json();
        if (!active) return;
        if (data.transaction) setTx(data.transaction);
        if (Array.isArray(data.logs)) setLogs(data.logs);
      } catch {
        // Backend offline: tetap tampilkan data lokal
      }
    })();

    return () => {
      active = false;
    };
  }, [transaction]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const nominal =
    tx.nominal !== undefined && tx.nominal !== null
      ? tx.nominal
      : Math.max((tx.total || 0) - (tx.fee || 0), 0);
  const fee = tx.fee || 0;
  const status = tx.status || 'Berhasil';
  const statusClass = STATUS_STYLES[status] || 'bg-zinc-100 text-zinc-700';

  const handleCopyToken = () => {
    if (navigator.clipboard && tx.plnToken) {
      navigator.clipboard.writeText(tx.plnToken).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className="receipt-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="receipt-dialog relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white shadow-xl">
        <div className="receipt-print p-6">
          {/* Toolbar (tidak ikut tercetak) */}
          <div className="no-print mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-[#18181B]">Struk Digital</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup struk"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F3F4F6] text-[#4B5563] transition-colors hover:bg-[#E5E7EB] hover:text-[#18181B]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Kop struk */}
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-lg font-bold tracking-tight text-[#18181B]">
                Bayar<span className="text-[#059669]">In</span>
              </p>
              <p className="mt-0.5 text-[11px] text-[#6B7280]">
                Bukti pembayaran digital
              </p>
            </div>
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold ${statusClass}`}
            >
              {status}
            </span>
          </div>

          {/* Ringkasan layanan */}
          <div className="mt-4 flex flex-col items-start gap-1.5 border-y border-dashed border-[#E5E7EB] py-4">
            <ServiceBadge category={tx.serviceCategory} />
            <p className="text-sm font-bold text-[#18181B]">{tx.serviceTitle}</p>
            {tx.detailLabel && (
              <p className="text-xs text-[#6B7280]">{tx.detailLabel}</p>
            )}
          </div>

          {/* Detail transaksi */}
          <div className="mt-4 space-y-2 text-xs">
            <DetailRow label="Nomor transaksi" value={tx.id} mono />
            {tx.invoiceId && (
              <DetailRow label="Nomor invoice" value={tx.invoiceId} />
            )}
            <DetailRow label="Tanggal" value={tx.date || '-'} />
            {tx.customerNumber && (
              <DetailRow label="Nomor pelanggan" value={tx.customerNumber} />
            )}
            <DetailRow label="Metode pembayaran" value={tx.method || '-'} />
          </div>

          {/* Rincian biaya */}
          <div className="mt-4 space-y-2 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[#6B7280]">Nominal</span>
              <span className="font-semibold text-[#18181B]">
                {formatRupiah(nominal)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#6B7280]">Biaya admin</span>
              <span className="font-semibold text-[#18181B]">
                {formatRupiah(fee)}
              </span>
            </div>
            <div className="border-t border-dashed border-[#E5E7EB] pt-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#18181B]">Total dibayar</span>
                <span className="text-sm font-bold text-[#059669]">
                  {formatRupiah(tx.total)}
                </span>
              </div>
            </div>
          </div>

          {/* Token listrik */}
          {tx.plnToken && (
            <div className="mt-4 rounded-xl border border-[#059669]/30 bg-[#ECFDF5] p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#047857]">
                Nomor Token Listrik (Stroom)
              </p>
              <div className="mt-1.5 flex items-center justify-between gap-2">
                <span className="font-mono text-sm font-bold tracking-wider text-[#18181B]">
                  {tx.plnToken}
                </span>
                <button
                  type="button"
                  onClick={handleCopyToken}
                  className="no-print inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 text-[11px] font-semibold text-[#059669] shadow-2xs"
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

          {/* Referensi PPOB */}
          {tx.ppobRef && (
            <div className="mt-3 space-y-2 text-xs">
              <DetailRow label="Referensi PPOB" value={tx.ppobRef} mono />
            </div>
          )}

          {/* Bukti pembayaran yang dilampirkan pengguna */}
          {tx.proofUrl && (
            <div className="mt-4 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                  Bukti Pembayaran
                </p>
                <a
                  href={tx.proofUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="no-print text-[11px] font-semibold text-[#059669] hover:text-[#047857]"
                >
                  Buka gambar
                </a>
              </div>
              <img
                src={tx.proofUrl}
                alt="Bukti pembayaran"
                className="mt-2.5 max-h-56 w-full rounded-lg border border-[#E5E7EB] bg-white object-contain"
              />
            </div>
          )}

          {/* Jejak komunikasi antar-service */}
          {logs.length > 0 && (
            <div className="mt-4 rounded-xl border border-[#E5E7EB] bg-white p-3.5">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                Jejak Komunikasi Terdistribusi
              </p>
              <ul className="space-y-1.5 text-[11px] text-[#374151]">
                {logs.map((log) => (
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

          <p className="mt-4 text-center text-[10px] leading-relaxed text-[#9CA3AF]">
            Struk ini dibuat otomatis oleh sistem BayarIn. Simpan sebagai bukti
            pembayaran yang sah.
          </p>

          {/* Aksi (tidak ikut tercetak) */}
          <div className="no-print mt-5 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#059669] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#047857]"
            >
              <Printer className="h-3.5 w-3.5" />
              Cetak / Simpan PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#D1D5DB] bg-white px-4 py-2.5 text-xs font-semibold text-[#374151] transition-colors hover:bg-[#F9FAFB]"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
