import express from 'express';
import cors from 'cors';
import crypto from 'node:crypto';
import path from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

try {
  process.loadEnvFile(path.join(__dirname, '..', '..', '.env.local'));
} catch {
  // .env.local opsional; fallback ke environment variable / default
}

const PORT = Number(process.env.ORDER_SERVICE_PORT || 3001);
const PAYMENT_SERVICE_URL = process.env.PAYMENT_SERVICE_URL || 'http://localhost:3002';
const PPOB_SERVICE_URL = process.env.PPOB_SERVICE_URL || 'http://localhost:3003';
const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET || 'bayarin-uas-shared-secret-2026';

// Koneksi MySQL (skema ada di database/schema.sql, inisialisasi: npm run db:init)
const dbConfig = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'bayarin_token',
  waitForConnections: true,
  connectionLimit: 10,
  timezone: 'Z',
};

const pool = mysql.createPool(dbConfig);

function formatDateLabel(date = new Date()) {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const day = date.getDate();
  const month = months[date.getMonth()];
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${day} ${month} ${year}, ${hours}:${minutes}`;
}

async function logEvent(orderId, source, eventType, note) {
  await pool.execute(
    `INSERT INTO webhook_logs (order_id, source, event_type, note, created_at)
     VALUES (?, ?, ?, ?, ?)`,
    [orderId, source, eventType, note, new Date()]
  );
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
      await logEvent(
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
      await logEvent(
        order.id,
        'ppob-service',
        'PPOB_FULFILLED',
        `PPOB berhasil memproses layanan (Ref: ${data.ppobRef})`
      );
      return data;
    } catch (err) {
      lastError = err;
      await logEvent(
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
    methodId: row.method_id,
    status: row.status,
    plnToken: row.pln_token,
    ppobRef: row.ppob_ref,
    proofUrl: row.payment_proof || null,
    date: row.date_label,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));

const UPLOADS_DIR = path.join(__dirname, 'uploads');
const MAX_PROOF_BYTES = 3 * 1024 * 1024;
const PROOF_EXTENSIONS = { png: 'png', jpg: 'jpg', webp: 'webp' };
app.use('/uploads', express.static(UPLOADS_DIR));

app.get('/health', (_req, res) => {
  res.json({ service: 'order-service', status: 'ok', port: PORT });
});

app.get('/api/transactions', async (_req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM transactions ORDER BY created_at DESC, id DESC'
    );
    res.json({ transactions: rows.map(mapTransactionRow) });
  } catch (err) {
    console.error('[order-service] GET /api/transactions error:', err);
    res.status(500).json({ error: 'Gagal memuat daftar transaksi' });
  }
});

app.get('/api/transactions/:id', async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM transactions WHERE id = ?', [req.params.id]);
    const row = rows[0];
    if (!row) {
      return res.status(404).json({ error: 'Transaksi tidak ditemukan' });
    }
    const [logs] = await pool.execute(
      'SELECT * FROM webhook_logs WHERE order_id = ? ORDER BY id ASC',
      [req.params.id]
    );
    return res.json({ transaction: mapTransactionRow(row), logs });
  } catch (err) {
    console.error('[order-service] GET /api/transactions/:id error:', err);
    return res.status(500).json({ error: 'Gagal memuat detail transaksi' });
  }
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
    const now = new Date();
    const dateLabel = formatDateLabel(now);

    await pool.execute(
      `INSERT INTO transactions (
        id, invoice_id, service_category, service_title, detail_label,
        customer_number, is_prepaid_pln, nominal, fee, total, method, method_id,
        status, pln_token, ppob_ref, idempotency_key, date_label, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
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
        methodId || null,
        'Pending',
        null,
        null,
        idempotencyKey,
        dateLabel,
        now,
        now,
      ]
    );

    await logEvent(orderId, 'order-service', 'ORDER_CREATED', `Order ${orderId} dibuat dengan status Pending`);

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
    await logEvent(
      orderId,
      'payment-service',
      'CHARGE_CREATED',
      `Charge dibuat di Payment Gateway (${method}, ${invoiceId})`
    );

    const [rows] = await pool.execute('SELECT * FROM transactions WHERE id = ?', [orderId]);
    return res.status(201).json({
      order: mapTransactionRow(rows[0]),
      payment,
    });
  } catch (err) {
    console.error('[order-service] POST /api/orders error:', err);
    return res.status(502).json({ error: err.message || 'Gagal membuat order' });
  }
});

// Unggah bukti pembayaran opsional (gambar base64 data URL) untuk sebuah order
app.post('/api/orders/:id/proof', async (req, res) => {
  try {
    const orderId = req.params.id;
    if (!/^[A-Za-z0-9-]+$/.test(orderId)) {
      return res.status(400).json({ error: 'ID order tidak valid' });
    }

    const [rows] = await pool.execute('SELECT * FROM transactions WHERE id = ?', [orderId]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Order tidak ditemukan' });
    }

    const { proofDataUrl } = req.body || {};
    const match =
      typeof proofDataUrl === 'string'
        ? proofDataUrl.match(/^data:image\/(png|jpe?g|webp);base64,([A-Za-z0-9+/=\s]+)$/i)
        : null;
    if (!match) {
      return res.status(400).json({
        error: 'Format bukti pembayaran harus gambar JPG, PNG, atau WEBP',
      });
    }

    const type = match[1].toLowerCase() === 'png' ? 'png' : match[1].toLowerCase() === 'webp' ? 'webp' : 'jpg';
    const buffer = Buffer.from(match[2].replace(/\s+/g, ''), 'base64');
    if (buffer.length === 0 || buffer.length > MAX_PROOF_BYTES) {
      return res.status(400).json({ error: 'Ukuran bukti pembayaran maksimal 3 MB' });
    }

    await mkdir(UPLOADS_DIR, { recursive: true });
    const filename = `${orderId}-${Date.now()}.${PROOF_EXTENSIONS[type]}`;
    await writeFile(path.join(UPLOADS_DIR, filename), buffer);
    const proofUrl = `/uploads/${filename}`;

    await pool.execute(
      'UPDATE transactions SET payment_proof = ?, updated_at = ? WHERE id = ?',
      [proofUrl, new Date(), orderId]
    );
    await logEvent(orderId, 'order-service', 'PROOF_UPLOADED', 'Bukti pembayaran diunggah oleh pengguna');

    const [updatedRows] = await pool.execute('SELECT * FROM transactions WHERE id = ?', [orderId]);
    return res.status(201).json({ transaction: mapTransactionRow(updatedRows[0]) });
  } catch (err) {
    console.error('[order-service] POST /api/orders/:id/proof error:', err);
    return res.status(500).json({ error: 'Gagal menyimpan bukti pembayaran' });
  }
});

app.post('/api/webhooks/payment', async (req, res) => {
  try {
    const { order_id: orderId, status, gross_amount: grossAmount, signature_key: signatureKey } = req.body;

    if (!orderId || !status || grossAmount === undefined || !signatureKey) {
      return res.status(400).json({ error: 'Payload webhook tidak valid' });
    }

    if (!verifySignature(orderId, status, grossAmount, signatureKey)) {
      await logEvent(orderId, 'order-service', 'WEBHOOK_REJECTED', 'Signature key webhook tidak valid');
      return res.status(401).json({ error: 'Signature key tidak valid' });
    }

    const [rows] = await pool.execute('SELECT * FROM transactions WHERE id = ?', [orderId]);
    const order = rows[0];
    if (!order) {
      return res.status(404).json({ error: 'Order tidak ditemukan' });
    }

    // Idempotency guard: if already Berhasil, ignore duplicate webhook
    if (order.status === 'Berhasil') {
      await logEvent(
        orderId,
        'order-service',
        'WEBHOOK_IDEMPOTENT',
        'Webhook duplikat diterima & diabaikan (idempotency guard)'
      );
      return res.json({ status: 'ignored_duplicate', transaction: mapTransactionRow(order) });
    }

    if (status === 'SETTLED') {
      await pool.execute('UPDATE transactions SET status = ?, updated_at = ? WHERE id = ?', [
        'Dibayar',
        new Date(),
        orderId,
      ]);
      await logEvent(
        orderId,
        'payment-service',
        'WEBHOOK_RECEIVED',
        `Webhook SETTLED diterima & diverifikasi (Rp ${grossAmount})`
      );

      try {
        const ppobData = await callPpobWithRetry(order, 3);
        await pool.execute(
          `UPDATE transactions
           SET status = ?, pln_token = ?, ppob_ref = ?, updated_at = ?
           WHERE id = ?`,
          ['Berhasil', ppobData.plnToken || null, ppobData.ppobRef || null, new Date(), orderId]
        );
      } catch (err) {
        await logEvent(
          orderId,
          'order-service',
          'PPOB_FAILED',
          `Penerbitan PPOB tertunda (status tetap Dibayar): ${err.message}`
        );
      }
    }

    const [updatedRows] = await pool.execute('SELECT * FROM transactions WHERE id = ?', [orderId]);
    return res.json({ status: 'processed', transaction: mapTransactionRow(updatedRows[0]) });
  } catch (err) {
    console.error('[order-service] POST /api/webhooks/payment error:', err);
    return res.status(500).json({ error: 'Gagal memproses webhook pembayaran' });
  }
});

app.post('/api/orders/:id/retry-fulfill', async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM transactions WHERE id = ?', [req.params.id]);
    const order = rows[0];
    if (!order) {
      return res.status(404).json({ error: 'Order tidak ditemukan' });
    }
    if (order.status === 'Berhasil') {
      return res.json({ transaction: mapTransactionRow(order) });
    }
    try {
      const ppobData = await callPpobWithRetry(order, 3);
      await pool.execute(
        `UPDATE transactions
         SET status = ?, pln_token = ?, ppob_ref = ?, updated_at = ?
         WHERE id = ?`,
        ['Berhasil', ppobData.plnToken || null, ppobData.ppobRef || null, new Date(), order.id]
      );
      const [updatedRows] = await pool.execute('SELECT * FROM transactions WHERE id = ?', [order.id]);
      return res.json({ transaction: mapTransactionRow(updatedRows[0]) });
    } catch (err) {
      return res.status(502).json({ error: err.message });
    }
  } catch (err) {
    console.error('[order-service] POST /api/orders/:id/retry-fulfill error:', err);
    return res.status(500).json({ error: 'Gagal memproses retry-fulfill' });
  }
});

app.listen(PORT, async () => {
  console.log(
    `[order-service] Running on http://localhost:${PORT} (MySQL: ${dbConfig.user}@${dbConfig.host}:${dbConfig.port}/${dbConfig.database})`
  );
  try {
    await pool.query('SELECT 1');
    console.log('[order-service] Koneksi MySQL OK');
  } catch (err) {
    console.error(`[order-service] Gagal terhubung ke MySQL: ${err.message}`);
    console.error('[order-service] Pastikan MySQL berjalan dan database sudah dibuat (npm run db:init).');
  }
});
