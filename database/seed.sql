-- =====================================================================
-- BayarIn — Data awal (seed) untuk database MySQL `bayarin_token`
-- Idempotent: aman dijalankan berulang (INSERT IGNORE).
-- Jalankan : mysql -u root -p < database/seed.sql
--            atau: npm run db:init
-- Data diambil dari src/data/mockData.js dan seed Order Service.
-- =====================================================================

SET NAMES utf8mb4;
USE bayarin_token;

-- Metode pembayaran
INSERT IGNORE INTO payment_methods (id, name, subtitle, badge, type, va_prefix, sort_order) VALUES
  ('qris', 'QRIS', 'Pindai dengan aplikasi pembayaran', 'QRIS', 'qris', NULL, 1),
  ('bca_va', 'BCA Virtual Account', 'Pembayaran melalui rekening BCA', 'BCA', 'va', '3901', 2),
  ('mandiri_va', 'Mandiri Virtual Account', 'Transfer melalui Livin\' atau ATM Mandiri', 'MANDIRI', 'va', '8950', 3),
  ('bni_va', 'BNI Virtual Account', 'Transfer melalui wondr atau ATM BNI', 'BNI', 'va', '8808', 4),
  ('gopay', 'GoPay', 'Pembayaran dengan saldo GoPay', 'GOPAY', 'ewallet', NULL, 5),
  ('ovo', 'OVO', 'Pembayaran dengan saldo OVO', 'OVO', 'ewallet', NULL, 6),
  ('dana', 'DANA', 'Pembayaran dengan saldo DANA', 'DANA', 'ewallet', NULL, 7);

-- Katalog produk layanan (nominal & biaya admin)
INSERT IGNORE INTO service_products (category, provider, product_name, nominal, fee, sort_order) VALUES
  ('Listrik PLN', 'PLN', 'Token Listrik Rp 20.000', 20000, 2500, 1),
  ('Listrik PLN', 'PLN', 'Token Listrik Rp 50.000', 50000, 2500, 2),
  ('Listrik PLN', 'PLN', 'Token Listrik Rp 100.000', 100000, 2500, 3),
  ('Listrik PLN', 'PLN', 'Token Listrik Rp 200.000', 200000, 2500, 4),
  ('Listrik PLN', 'PLN', 'Token Listrik Rp 500.000', 500000, 2500, 5),
  ('Listrik PLN', 'PLN', 'Token Listrik Rp 1.000.000', 1000000, 2500, 6),
  ('Listrik PLN', 'PLN', 'Tagihan Listrik PLN Pascabayar', 247500, 2500, 7),
  ('Internet & Wi-Fi', 'IndiHome', 'Tagihan Wi-Fi IndiHome', 385000, 2500, 8),
  ('Internet & Wi-Fi', 'Biznet', 'Tagihan Wi-Fi Biznet', 375000, 2500, 9),
  ('Internet & Wi-Fi', 'MyRepublic', 'Tagihan Wi-Fi MyRepublic', 335000, 2500, 10),
  ('Internet & Wi-Fi', 'First Media', 'Tagihan Wi-Fi First Media', 430500, 2500, 11),
  ('E-Wallet', 'GoPay', 'Top Up GoPay Rp 10.000', 10000, 1500, 12),
  ('E-Wallet', 'GoPay', 'Top Up GoPay Rp 20.000', 20000, 1500, 13),
  ('E-Wallet', 'GoPay', 'Top Up GoPay Rp 50.000', 50000, 1500, 14),
  ('E-Wallet', 'GoPay', 'Top Up GoPay Rp 100.000', 100000, 1500, 15),
  ('E-Wallet', 'GoPay', 'Top Up GoPay Rp 200.000', 200000, 1500, 16),
  ('E-Wallet', 'GoPay', 'Top Up GoPay Rp 500.000', 500000, 1500, 17),
  ('E-Wallet', 'OVO', 'Top Up OVO Rp 10.000', 10000, 1500, 18),
  ('E-Wallet', 'OVO', 'Top Up OVO Rp 20.000', 20000, 1500, 19),
  ('E-Wallet', 'OVO', 'Top Up OVO Rp 50.000', 50000, 1500, 20),
  ('E-Wallet', 'OVO', 'Top Up OVO Rp 100.000', 100000, 1500, 21),
  ('E-Wallet', 'OVO', 'Top Up OVO Rp 200.000', 200000, 1500, 22),
  ('E-Wallet', 'OVO', 'Top Up OVO Rp 500.000', 500000, 1500, 23),
  ('E-Wallet', 'DANA', 'Top Up DANA Rp 10.000', 10000, 1500, 24),
  ('E-Wallet', 'DANA', 'Top Up DANA Rp 20.000', 20000, 1500, 25),
  ('E-Wallet', 'DANA', 'Top Up DANA Rp 50.000', 50000, 1500, 26),
  ('E-Wallet', 'DANA', 'Top Up DANA Rp 100.000', 100000, 1500, 27),
  ('E-Wallet', 'DANA', 'Top Up DANA Rp 200.000', 200000, 1500, 28),
  ('E-Wallet', 'DANA', 'Top Up DANA Rp 500.000', 500000, 1500, 29),
  ('E-Wallet', 'ShopeePay', 'Top Up ShopeePay Rp 10.000', 10000, 1500, 30),
  ('E-Wallet', 'ShopeePay', 'Top Up ShopeePay Rp 20.000', 20000, 1500, 31),
  ('E-Wallet', 'ShopeePay', 'Top Up ShopeePay Rp 50.000', 50000, 1500, 32),
  ('E-Wallet', 'ShopeePay', 'Top Up ShopeePay Rp 100.000', 100000, 1500, 33),
  ('E-Wallet', 'ShopeePay', 'Top Up ShopeePay Rp 200.000', 200000, 1500, 34),
  ('E-Wallet', 'ShopeePay', 'Top Up ShopeePay Rp 500.000', 500000, 1500, 35),
  ('E-Wallet', 'LinkAja', 'Top Up LinkAja Rp 10.000', 10000, 1500, 36),
  ('E-Wallet', 'LinkAja', 'Top Up LinkAja Rp 20.000', 20000, 1500, 37),
  ('E-Wallet', 'LinkAja', 'Top Up LinkAja Rp 50.000', 50000, 1500, 38),
  ('E-Wallet', 'LinkAja', 'Top Up LinkAja Rp 100.000', 100000, 1500, 39),
  ('E-Wallet', 'LinkAja', 'Top Up LinkAja Rp 200.000', 200000, 1500, 40),
  ('E-Wallet', 'LinkAja', 'Top Up LinkAja Rp 500.000', 500000, 1500, 41);

-- Contoh transaksi awal (sama dengan seed Order Service sebelumnya)
INSERT IGNORE INTO transactions (id, invoice_id, service_category, service_title, detail_label, customer_number, is_prepaid_pln, nominal, fee, total, method, method_id, status, pln_token, ppob_ref, idempotency_key, date_label, created_at, updated_at) VALUES
  ('BYR-20261116-02', 'INV-202611', 'E-Wallet', 'Top Up GoPay Rp 100.000', 'GoPay · 081392707423', '081392707423', 0, 100000, 1500, 101500, 'QRIS', 'qris', 'Berhasil', NULL, 'EW-REF-9001', 'seed-1', '16 Nov 2026, 11:05', '2026-11-16 04:05:00.000', '2026-11-16 04:05:00.000'),
  ('BYR-20261115-03', 'INV-202610', 'Listrik PLN', 'Token Listrik PLN', 'Token Rp 500.000 · 14235678901', '14235678901', 1, 500000, 2500, 502500, 'QRIS', 'qris', 'Berhasil', '4819-2031-9942-1104-5521', 'PLN-REF-9002', 'seed-2', '15 Nov 2026, 09:10', '2026-11-15 02:10:00.000', '2026-11-15 02:10:00.000'),
  ('BYR-20261110-04', 'INV-202609', 'Internet & Wi-Fi', 'Tagihan Wi-Fi IndiHome', 'IndiHome · ID 9076518', '9076518', 0, 430500, 2500, 433000, 'BCA Virtual Account', 'bca_va', 'Berhasil', NULL, 'ISP-REF-9003', 'seed-3', '10 Nov 2026, 19:45', '2026-11-10 12:45:00.000', '2026-11-10 12:45:00.000');

