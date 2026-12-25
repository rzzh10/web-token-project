import React, { useCallback, useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import HomeView from './components/HomeView';
import PlnPaymentView from './components/PlnPaymentView';
import InternetPaymentView from './components/InternetPaymentView';
import EwalletPaymentView from './components/EwalletPaymentView';
import HistoryView from './components/HistoryView';
import PaymentModal from './components/PaymentModal';
import ReceiptModal from './components/ReceiptModal';
import { INITIAL_TRANSACTIONS } from './data/mockData';

export default function App() {
  const [activePage, setActivePage] = useState('beranda'); // 'beranda' | 'pln' | 'internet' | 'ewallet' | 'riwayat'
  const [checkoutData, setCheckoutData] = useState(null);
  const [receiptTx, setReceiptTx] = useState(null);
  const [transactions, setTransactions] = useState(INITIAL_TRANSACTIONS);
  const [nodesStatus, setNodesStatus] = useState({
    order: false,
    payment: false,
    ppob: false,
  });

  const fetchTransactions = useCallback(async () => {
    try {
      const res = await fetch('/api/transactions');
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.transactions)) {
        setTransactions(data.transactions);
      }
    } catch {
      // Keep fallback data if backend is offline
    }
  }, []);

  const checkHealth = useCallback(async () => {
    const check = async (url) => {
      try {
        const res = await fetch(url);
        return res.ok;
      } catch {
        return false;
      }
    };
    const [order, payment, ppob] = await Promise.all([
      check('/health/order'),
      check('/health/payment'),
      check('/health/ppob'),
    ]);
    setNodesStatus({ order, payment, ppob });
  }, []);

  useEffect(() => {
    fetchTransactions();
    checkHealth();
    const timer = setInterval(checkHealth, 10000);
    return () => clearInterval(timer);
  }, [fetchTransactions, checkHealth]);

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F7F7F5] text-[#18181B]">
      <Navbar activePage={activePage} onNavigate={setActivePage} />

      <main className="w-full flex-1 px-4 py-8 sm:px-8 lg:px-12">
        {activePage === 'beranda' && (
          <HomeView
            transactions={transactions}
            onSelectService={setActivePage}
            onViewAllHistory={() => setActivePage('riwayat')}
          />
        )}

        {activePage === 'pln' && (
          <PlnPaymentView
            onBack={() => setActivePage('beranda')}
            onProceed={setCheckoutData}
          />
        )}

        {activePage === 'internet' && (
          <InternetPaymentView
            onBack={() => setActivePage('beranda')}
            onProceed={setCheckoutData}
          />
        )}

        {activePage === 'ewallet' && (
          <EwalletPaymentView
            onBack={() => setActivePage('beranda')}
            onProceed={setCheckoutData}
          />
        )}

        {activePage === 'riwayat' && (
          <HistoryView
            transactions={transactions}
            onViewReceipt={setReceiptTx}
          />
        )}
      </main>

      {/* Distributed Nodes Status Footer */}
      <footer className="border-t border-[#E5E7EB] bg-white px-4 py-3 sm:px-8 lg:px-12">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6B7280]">
          <span>Arsitektur Sistem Terdistribusi — BayarIn</span>
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`h-2 w-2 rounded-full ${
                  nodesStatus.order ? 'bg-[#059669]' : 'bg-[#D1D5DB]'
                }`}
              />
              Order Service (:3001)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`h-2 w-2 rounded-full ${
                  nodesStatus.payment ? 'bg-[#059669]' : 'bg-[#D1D5DB]'
                }`}
              />
              Payment Service (:3002)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`h-2 w-2 rounded-full ${
                  nodesStatus.ppob ? 'bg-[#059669]' : 'bg-[#D1D5DB]'
                }`}
              />
              PPOB Service (:3003)
            </span>
          </div>
        </div>
      </footer>

      {checkoutData && (
        <PaymentModal
          checkoutData={checkoutData}
          onClose={() => setCheckoutData(null)}
          onPaymentCompleted={fetchTransactions}
          onViewReceipt={(tx) => {
            setCheckoutData(null);
            setReceiptTx(tx);
          }}
          onViewHistory={() => {
            setCheckoutData(null);
            setActivePage('riwayat');
          }}
        />
      )}

      {receiptTx && (
        <ReceiptModal transaction={receiptTx} onClose={() => setReceiptTx(null)} />
      )}
    </div>
  );
}
