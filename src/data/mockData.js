export function formatRupiah(amount) {
  return `Rp ${Number(amount || 0).toLocaleString('id-ID')}`;
}

export function formatTransactionDate(date = new Date()) {
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
    'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
  ];
  const day = date.getDate();
  const month = months[date.getMonth()];
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${day} ${month} ${year}, ${hours}:${minutes}`;
}

export function generateInvoiceId() {
  return `INV-${Math.floor(100000 + Math.random() * 900000)}`;
}

export function generateTransactionId() {
  return `BYR-${Date.now()}`;
}

export function generatePlnToken() {
  const groups = [];
  for (let i = 0; i < 5; i += 1) {
    groups.push(String(Math.floor(1000 + Math.random() * 9000)));
  }
  return groups.join('-');
}

export const PLN_NOMINALS = [20000, 50000, 100000, 200000, 500000, 1000000];
export const PLN_FEE = 2500;

export const INTERNET_PROVIDERS = [
  { id: 'indihome', name: 'IndiHome', baseBill: 385000 },
  { id: 'biznet', name: 'Biznet', baseBill: 375000 },
  { id: 'myrepublic', name: 'MyRepublic', baseBill: 335000 },
  { id: 'firstmedia', name: 'First Media', baseBill: 430500 },
];
export const INTERNET_FEE = 2500;

export const EWALLET_PROVIDERS = ['GoPay', 'OVO', 'DANA', 'ShopeePay', 'LinkAja'];
export const EWALLET_NOMINALS = [10000, 20000, 50000, 100000, 200000, 500000];
export const EWALLET_FEE = 1500;

export const PAYMENT_METHODS = [
  {
    id: 'qris',
    name: 'QRIS',
    subtitle: 'Pindai dengan aplikasi pembayaran',
    badge: 'QRIS',
    type: 'qris',
  },
  {
    id: 'bca_va',
    name: 'BCA Virtual Account',
    subtitle: 'Pembayaran melalui rekening BCA',
    badge: 'BCA',
    type: 'va',
    vaPrefix: '3901',
  },
  {
    id: 'mandiri_va',
    name: 'Mandiri Virtual Account',
    subtitle: "Transfer melalui Livin' atau ATM Mandiri",
    badge: 'MANDIRI',
    type: 'va',
    vaPrefix: '8950',
  },
  {
    id: 'bni_va',
    name: 'BNI Virtual Account',
    subtitle: 'Transfer melalui wondr atau ATM BNI',
    badge: 'BNI',
    type: 'va',
    vaPrefix: '8808',
  },
  {
    id: 'gopay',
    name: 'GoPay',
    subtitle: 'Pembayaran dengan saldo GoPay',
    badge: 'GOPAY',
    type: 'ewallet',
  },
  {
    id: 'ovo',
    name: 'OVO',
    subtitle: 'Pembayaran dengan saldo OVO',
    badge: 'OVO',
    type: 'ewallet',
  },
  {
    id: 'dana',
    name: 'DANA',
    subtitle: 'Pembayaran dengan saldo DANA',
    badge: 'DANA',
    type: 'ewallet',
  },
];

export const INITIAL_TRANSACTIONS = [
  {
    id: 'BYR-20261116-02',
    serviceCategory: 'E-Wallet',
    serviceTitle: 'Top Up GoPay Rp 100.000',
    date: '16 Nov 2026, 11:05',
    method: 'QRIS',
    total: 101500,
    status: 'Berhasil',
  },
  {
    id: 'BYR-20261115-03',
    serviceCategory: 'Listrik PLN',
    serviceTitle: 'Token Listrik PLN',
    date: '15 Nov 2026, 09:10',
    method: 'QRIS',
    total: 502500,
    status: 'Berhasil',
  },
  {
    id: 'BYR-20261110-04',
    serviceCategory: 'Internet & Wi-Fi',
    serviceTitle: 'Tagihan Wi-Fi IndiHome',
    date: '10 Nov 2026, 19:45',
    method: 'BCA Virtual Account',
    total: 433000,
    status: 'Berhasil',
  },
];
