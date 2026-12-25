-- =====================================================================
-- BayarIn (bayarin-pembayaran-token) — Skema Database MySQL
-- Engine   : InnoDB, charset utf8mb4
-- Cocok    : MySQL 8.x / MariaDB 10.4+
-- Jalankan : mysql -u root -p < database/schema.sql
--            atau: npm run db:init  (membuat DB + tabel + seed)
-- =====================================================================

SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS bayarin_token
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE bayarin_token;

-- ---------------------------------------------------------------------
-- Master: metode pembayaran
-- Sumber: src/data/mockData.js -> PAYMENT_METHODS
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS payment_methods (
  id          VARCHAR(32)  NOT NULL,
  name        VARCHAR(64)  NOT NULL,
  subtitle    VARCHAR(160) NOT NULL DEFAULT '',
  badge       VARCHAR(32)  NOT NULL DEFAULT '',
  type        ENUM('qris','va','ewallet') NOT NULL,
  va_prefix   VARCHAR(8)   NULL,
  is_active   TINYINT(1)   NOT NULL DEFAULT 1,
  sort_order  INT          NOT NULL DEFAULT 0,
  created_at  DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at  DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Master: katalog produk layanan (PLN, Internet & Wi-Fi, E-Wallet)
-- Sumber: src/data/mockData.js -> PLN_NOMINALS, INTERNET_PROVIDERS,
--         EWALLET_PROVIDERS, EWALLET_NOMINALS, serta komponen biaya admin
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS service_products (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  category      ENUM('Listrik PLN','Internet & Wi-Fi','E-Wallet') NOT NULL,
  provider      VARCHAR(64)  NOT NULL,
  product_name  VARCHAR(120) NOT NULL,
  nominal       BIGINT UNSIGNED NOT NULL,
  fee           BIGINT UNSIGNED NOT NULL DEFAULT 0,
  is_active     TINYINT(1) NOT NULL DEFAULT 1,
  sort_order    INT NOT NULL DEFAULT 0,
  created_at    DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at    DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_service_products (category, provider, product_name),
  KEY idx_service_products_category (category, is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Transaksi / order (dipakai Order Service)
-- status: Pending -> Dibayar (webhook SETTLED) -> Berhasil (PPOB sukses)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS transactions (
  id                VARCHAR(32)  NOT NULL,
  invoice_id        VARCHAR(32)  NOT NULL,
  service_category  VARCHAR(50)  NOT NULL,
  service_title     VARCHAR(150) NOT NULL,
  detail_label      VARCHAR(160) NOT NULL DEFAULT '',
  customer_number   VARCHAR(32)  NOT NULL DEFAULT '',
  is_prepaid_pln    TINYINT(1)   NOT NULL DEFAULT 0,
  nominal           BIGINT UNSIGNED NOT NULL,
  fee               BIGINT UNSIGNED NOT NULL DEFAULT 0,
  total             BIGINT UNSIGNED NOT NULL,
  method            VARCHAR(64)  NOT NULL,
  method_id         VARCHAR(32)  NULL,
  status            ENUM('Pending','Dibayar','Berhasil','Gagal') NOT NULL DEFAULT 'Pending',
  pln_token         VARCHAR(32)  NULL,
  ppob_ref          VARCHAR(32)  NULL,
  payment_proof     VARCHAR(255) NULL,
  idempotency_key   VARCHAR(36)  NOT NULL,
  date_label        VARCHAR(40)  NOT NULL,
  created_at        DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at        DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_transactions_idempotency (idempotency_key),
  KEY idx_transactions_invoice (invoice_id),
  KEY idx_transactions_status (status),
  KEY idx_transactions_category (service_category),
  KEY idx_transactions_method (method_id),
  KEY idx_transactions_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Jejak webhook / event komunikasi antar-service (dipakai Order Service)
-- Tidak memakai FK ke transactions karena event penolakan webhook bisa
-- dicatat untuk order_id yang tidak ada.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS webhook_logs (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_id    VARCHAR(32)  NOT NULL,
  source      VARCHAR(32)  NOT NULL,
  event_type  VARCHAR(40)  NOT NULL,
  note        VARCHAR(255) NOT NULL,
  created_at  DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_webhook_logs_order (order_id, id),
  KEY idx_webhook_logs_type (event_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Charge / sesi pembayaran (data Payment Service, pengganti Map in-memory)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS payment_charges (
  charge_id     VARCHAR(24)  NOT NULL,
  order_id      VARCHAR(32)  NOT NULL,
  invoice_id    VARCHAR(32)  NOT NULL,
  gross_amount  BIGINT UNSIGNED NOT NULL,
  method_id     VARCHAR(32)  NOT NULL,
  method_name   VARCHAR(64)  NOT NULL,
  va_number     VARCHAR(32)  NULL,
  qr_string     VARCHAR(255) NULL,
  status        ENUM('PENDING','SETTLED','EXPIRED','FAILED') NOT NULL DEFAULT 'PENDING',
  paid_at       DATETIME(3)  NULL,
  created_at    DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at    DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (charge_id),
  UNIQUE KEY uq_payment_charges_order (order_id),
  KEY idx_payment_charges_status (status),
  KEY idx_payment_charges_invoice (invoice_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Hasil pemenuhan PPOB (data PPOB Service, pengganti Map idempotency)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ppob_fulfillments (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_id          VARCHAR(32)  NOT NULL,
  idempotency_key   VARCHAR(36)  NULL,
  ppob_ref          VARCHAR(32)  NOT NULL,
  service_category  VARCHAR(50)  NOT NULL,
  service_title     VARCHAR(150) NOT NULL,
  customer_number   VARCHAR(32)  NOT NULL DEFAULT '',
  is_prepaid_pln    TINYINT(1)   NOT NULL DEFAULT 0,
  pln_token         VARCHAR(32)  NULL,
  fulfilled_at      DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_ppob_idempotency (idempotency_key),
  KEY idx_ppob_order (order_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
