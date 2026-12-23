import express from 'express';
import cors from 'cors';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.ORDER_SERVICE_PORT || 3001);
const PAYMENT_SERVICE_URL = process.env.PAYMENT_SERVICE_URL || 'http://localhost:3002';
const PPOB_SERVICE_URL = process.env.PPOB_SERVICE_URL || 'http://localhost:3003';
const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET || 'bayarin-uas-shared-secret-2026';

const dbPath = path.join(__dirname, 'bayarin.db');
const db = new DatabaseSync(dbPath);

// Initialize SQLite schema
db.exec(`
  CREATE TABLE IF NOT EXISTS transactions (
    id TEXT PRIMARY KEY,
    invoice_id TEXT NOT NULL,
    service_category TEXT NOT NULL,
    service_title TEXT NOT NULL,
    detail_label TEXT,
    customer_number TEXT,
    is_prepaid_pln INTEGER DEFAULT 0,
    nominal INTEGER NOT NULL,
    fee INTEGER NOT NULL,
    total INTEGER NOT NULL,
    method TEXT NOT NULL,
    status TEXT NOT NULL,
    pln_token TEXT,
    ppob_ref TEXT,
    idempotency_key TEXT UNIQUE,
    date_label TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS webhook_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id TEXT NOT NULL,
    source TEXT NOT NULL,
    event_type TEXT NOT NULL,
    note TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
`);

// Seed initial sample rows if database is empty
const countRow = db.prepare('SELECT COUNT(*) AS count FROM transactions').get();
if (countRow.count === 0) {
  const insertSeed = db.prepare(`
    INSERT INTO transactions (
      id, invoice_id, service_category, service_title, detail_label,
      customer_number, is_prepaid_pln, nominal, fee, total, method,
      status, pln_token, ppob_ref, idempotency_key, date_label, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const nowIso = new Date().toISOString();
  const seeds = [
    [
      'BYR-20261116-02', 'INV-202611', 'E-Wallet', 'Top Up GoPay Rp 100.000',
      'GoPay · 081392707423', '081392707423', 0, 100000, 1500, 101500, 'QRIS',
      'Berhasil', null, 'EW-REF-9001', 'seed-1', '16 Nov 2026, 11:05', nowIso, nowIso,
    ],
    [
      'BYR-20261115-03', 'INV-202610', 'Listrik PLN', 'Token Listrik PLN',
      'Token Rp 500.000 · 14235678901', '14235678901', 1, 500000, 2500, 502500, 'QRIS',
      'Berhasil', '4819-2031-9942-1104-5521', 'PLN-REF-9002', 'seed-2', '15 Nov 2026, 09:10', nowIso, nowIso,
    ],
    [
      'BYR-20261110-04', 'INV-202609', 'Internet & Wi-Fi', 'Tagihan Wi-Fi IndiHome',
      'IndiHome · ID 9076518', '9076518', 0, 430500, 2500, 433000, 'BCA Virtual Account',
      'Berhasil', null, 'ISP-REF-9003', 'seed-3', '10 Nov 2026, 19:45', nowIso, nowIso,
    ],
  ];

  for (const row of seeds) {
    insertSeed.run(...row);
  }
}

function formatDateLabel(date = new Date()) {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const day = date.getDate();
  const month = months[date.getMonth()];
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${day} ${month} ${year}, ${hours}:${minutes}`;
}

function logEvent(orderId, source, eventType, note) {
  db.prepare(`
    INSERT INTO webhook_logs (order_id, source, event_type, note, created_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(orderId, source, eventType, note, new Date().toISOString());
}

function verifySignature(orderId, status, grossAmount, signatureKey) {
  const expected = crypto
    .createHmac('sha256', WEBHOOK_SECRET)
    .update(`${orderId}|${status}|${grossAmount}`)
    .digest('hex');
  return expected === signatureKey;
}

async function callPpobWithRetry(order, maxAttempts = 3) {
  let lastError = null;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      logEvent(
        order.id,
        'order-service',
        'PPOB_REQUEST',
        `Mengirim permintaan pemenuhan ke PPOB Service (percobaan ${attempt}/${maxAttempts})`
      );

      const response = await fetch(`${PPOB_SERVICE_URL}/v1/fulfill`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: order.id,
          idempotencyKey: order.idempotency_key,
          serviceCategory: order.service_category,
          serviceTitle: order.service_title,
          customerNumber: order.customer_number,
          isPrepaidPln: Boolean(order.is_prepaid_pln),
          nominal: order.nominal,
        }),
      });

      if (!response.ok) {
        const errBody = await response.text();
        throw new Error(`HTTP ${response.status}: ${errBody}`);
      }

      const data = await response.json();
      logEvent(
        order.id,
        'ppob-service',
        'PPOB_FULFILLED',
        `PPOB berhasil memproses layanan (Ref: ${data.ppobRef})`
      );
      return data;
    } catch (err) {
      lastError = err;
      logEvent(
        order.id,
        'order-service',
        'PPOB_RETRY',
        `Gagal menghubungi PPOB (percobaan ${attempt}): ${err.message}`
      );
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 400 * attempt));
      }
    }
  }
  throw lastError;
}

function mapTransactionRow(row) {
  return {
    id: row.id,
    invoiceId: row.invoice_id,
    serviceCategory: row.service_category,
    serviceTitle: row.service_title,
    detailLabel: row.detail_label,
    customerNumber: row.customer_number,
    isPrepaidPln: Boolean(row.is_prepaid_pln),
    nominal: row.nominal,
    fee: row.fee,
    total: row.total,
    method: row.method,
    status: row.status,
    plnToken: row.pln_token,
    ppobRef: row.ppob_ref,
    date: row.date_label,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const app = express();
app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ service: 'order-service', status: 'ok', port: PORT });
});

app.get('/api/transactions', (_req, res) => {
  const rows = db
    .prepare('SELECT * FROM transactions ORDER BY created_at DESC, rowid DESC')
    .all();
  res.json({ transactions: rows.map(mapTransactionRow) });
});

app.get('/api/transactions/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM transactions WHERE id = ?').get(req.params.id);
  if (!row) {
    return res.status(404).json({ error: 'Transaksi tidak ditemukan' });
  }
  const logs = db
    .prepare('SELECT * FROM webhook_logs WHERE order_id = ? ORDER BY id ASC')
    .all(req.params.id);
  return res.json({ transaction: mapTransactionRow(row), logs });
});

app.post('/api/orders', async (req, res) => {
  try {
    const {
      serviceCategory,
      serviceTitle,
      detailLabel,
      customerNumber,
      isPrepaidPln,
      nominal,
      fee,
      total,
      method,
      methodId,
    } = req.body;

    if (!serviceCategory || !serviceTitle || !total || !method) {
      return res.status(400).json({ error: 'Payload order tidak lengkap' });
    }

    const orderId = `BYR-${Date.now()}`;
    const invoiceId = `INV-${Math.floor(100000 + Math.random() * 900000)}`;
    const idempotencyKey = crypto.randomUUID();
    const nowIso = new Date().toISOString();
    const dateLabel = formatDateLabel(new Date());

    db.prepare(`
      INSERT INTO transactions (
        id, invoice_id, service_category, service_title, detail_label,
        customer_number, is_prepaid_pln, nominal, fee, total, method,
        status, pln_token, ppob_ref, idempotency_key, date_label, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      orderId,
      invoiceId,
      serviceCategory,
      serviceTitle,
      detailLabel || '',
      customerNumber || '',
      isPrepaidPln ? 1 : 0,
      Number(nominal || total),
      Number(fee || 0),
      Number(total),
      method,
      'Pending',
      null,
      null,
      idempotencyKey,
      dateLabel,
      nowIso,
      nowIso
    );

    logEvent(orderId, 'order-service', 'ORDER_CREATED', `Order ${orderId} dibuat dengan status Pending`);

    // Call Payment Service (Node 3) to create charge
    const chargeRes = await fetch(`${PAYMENT_SERVICE_URL}/v1/charge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderId,
        invoiceId,
        grossAmount: Number(total),
        methodId: methodId || 'qris',
        methodName: method,
        customerNumber: customerNumber || '',
      }),
    });

    if (!chargeRes.ok) {
      const errText = await chargeRes.text();
      throw new Error(`Payment Service error: ${errText}`);
    }

    const payment = await chargeRes.json();
    logEvent(
      orderId,
      'payment-service',
      'CHARGE_CREATED',
      `Charge dibuat di Payment Gateway (${method}, ${invoiceId})`
    );

    const createdRow = db.prepare('SELECT * FROM transactions WHERE id = ?').get(orderId);
    return res.status(201).json({
      order: mapTransactionRow(createdRow),
      payment,
    });
  } catch (err) {
    console.error('[order-service] POST /api/orders error:', err);
    return res.status(502).json({ error: err.message || 'Gagal membuat order' });
  }
});

app.post('/api/webhooks/payment', async (req, res) => {
  const { order_id: orderId, status, gross_amount: grossAmount, signature_key: signatureKey } = req.body;

  if (!orderId || !status || grossAmount === undefined || !signatureKey) {
    return res.status(400).json({ error: 'Payload webhook tidak valid' });
  }

  if (!verifySignature(orderId, status, grossAmount, signatureKey)) {
    logEvent(orderId, 'order-service', 'WEBHOOK_REJECTED', 'Signature key webhook tidak valid');
    return res.status(401).json({ error: 'Signature key tidak valid' });
  }

  const order = db.prepare('SELECT * FROM transactions WHERE id = ?').get(orderId);
  if (!order) {
    return res.status(404).json({ error: 'Order tidak ditemukan' });
  }

  // Idempotency guard: if already Berhasil, ignore duplicate webhook
  if (order.status === 'Berhasil') {
    logEvent(
      orderId,
      'order-service',
      'WEBHOOK_IDEMPOTENT',
      'Webhook duplikat diterima & diabaikan (idempotency guard)'
    );
    return res.json({ status: 'ignored_duplicate', transaction: mapTransactionRow(order) });
  }

  if (status === 'SETTLED') {
    const nowIso = new Date().toISOString();
    db.prepare('UPDATE transactions SET status = ?, updated_at = ? WHERE id = ?').run(
      'Dibayar',
      nowIso,
      orderId
    );
    logEvent(
      orderId,
      'payment-service',
      'WEBHOOK_RECEIVED',
      `Webhook SETTLED diterima & diverifikasi (Rp ${grossAmount})`
    );

    try {
      const ppobData = await callPpobWithRetry(order, 3);
      db.prepare(`
        UPDATE transactions
        SET status = ?, pln_token = ?, ppob_ref = ?, updated_at = ?
        WHERE id = ?
      `).run(
        'Berhasil',
        ppobData.plnToken || null,
        ppobData.ppobRef || null,
        new Date().toISOString(),
        orderId
      );
    } catch (err) {
      logEvent(
        orderId,
        'order-service',
        'PPOB_FAILED',
        `Penerbitan PPOB tertunda (status tetap Dibayar): ${err.message}`
      );
    }
  }

  const updated = db.prepare('SELECT * FROM transactions WHERE id = ?').get(orderId);
  return res.json({ status: 'processed', transaction: mapTransactionRow(updated) });
});

app.post('/api/orders/:id/retry-fulfill', async (req, res) => {
  const order = db.prepare('SELECT * FROM transactions WHERE id = ?').get(req.params.id);
  if (!order) {
    return res.status(404).json({ error: 'Order tidak ditemukan' });
  }
  if (order.status === 'Berhasil') {
    return res.json({ transaction: mapTransactionRow(order) });
  }
  try {
    const ppobData = await callPpobWithRetry(order, 3);
    db.prepare(`
      UPDATE transactions
      SET status = ?, pln_token = ?, ppob_ref = ?, updated_at = ?
      WHERE id = ?
    `).run(
      'Berhasil',
      ppobData.plnToken || null,
      ppobData.ppobRef || null,
      new Date().toISOString(),
      order.id
    );
    const updated = db.prepare('SELECT * FROM transactions WHERE id = ?').get(order.id);
    return res.json({ transaction: mapTransactionRow(updated) });
  } catch (err) {
    return res.status(502).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`[order-service] Running on http://localhost:${PORT} (SQLite: ${dbPath})`);
});
