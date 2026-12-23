import React from 'react';
import { ArrowUpRight } from 'lucide-react';

export default function Navbar({ activePage, onNavigate }) {
  const isHome = activePage !== 'riwayat';
  const isHistory = activePage === 'riwayat';

  return (
    <header className="sticky top-0 z-30 w-full border-b border-[#E5E7EB] bg-white">
      <div className="flex h-16 w-full items-center justify-between px-4 sm:px-8 lg:px-12">
        {/* Brand Logo */}
        <button
          type="button"
          onClick={() => onNavigate('beranda')}
          className="flex items-center gap-2.5 focus:outline-none"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#059669] text-white shadow-xs">
            <ArrowUpRight className="h-4 w-4 stroke-[2.5]" />
          </div>
          <span className="text-lg font-bold tracking-tight text-[#18181B]">
            Bayar<span className="text-[#059669]">In</span>
          </span>
        </button>

        {/* Center Navigation Links */}
        <nav className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => onNavigate('beranda')}
            className={`text-sm font-medium transition-colors ${
              isHome
                ? 'font-semibold text-[#059669]'
                : 'text-[#6B7280] hover:text-[#18181B]'
            }`}
          >
            Beranda
          </button>
          <button
            type="button"
            onClick={() => onNavigate('riwayat')}
            className={`text-sm font-medium transition-colors ${
              isHistory
                ? 'font-semibold text-[#059669]'
                : 'text-[#6B7280] hover:text-[#18181B]'
            }`}
          >
            Riwayat
          </button>
        </nav>

        {/* Right Tagline */}
        <div className="hidden text-xs text-[#9CA3AF] sm:block">
          Pembayaran mudah setiap hari
        </div>
      </div>
    </header>
  );
}
