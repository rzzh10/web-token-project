import React from 'react';

const BADGE_STYLES = {
  'Listrik PLN': 'bg-[#FEF3C7] text-[#92400E]',
  'Internet & Wi-Fi': 'bg-[#DCFCE7] text-[#166534]',
  'E-Wallet': 'bg-[#F3E8FF] text-[#6B21A8]',
};

export default function ServiceBadge({ category }) {
  const style = BADGE_STYLES[category] || 'bg-zinc-100 text-zinc-700';
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${style}`}
    >
      {category}
    </span>
  );
}
