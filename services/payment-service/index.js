import express from 'express';
import cors from 'cors';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

try {
  process.loadEnvFile(path.join(__dirname, '..', '..', '.env.local'));
} catch {
  // .env.local opsional; fallback ke environment variable / default
}

const PORT = Number(process.env.PAYMENT_SERVICE_PORT || 3002);
const ORDER_WEBHOOK_URL =
  process.env.ORDER_WEBHOOK_URL || 'http://localhost:3001/api/webhooks/payment';
const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET || 'bayarin-uas-shared-secret-2026';

const charges = new Map();

const VA_PREFIXES = {
  bca_va: '3901',
  mandiri_va: '8950',
  bni_va: '8808',
};

function signWebhook(orderId, status, grossAmount) {
  return crypto
    .createHmac('sha256', WEBHOOK_SECRET)
    .update(`${orderId}|${status}|${grossAmount}`)
    .digest('hex');
}

async function dispatchWebhook(charge) {
  const payload = {
    order_id: charge.orderId,
    invoice_id: charge.invoiceId,
    status: 'SETTLED',
    gross_amount: charge.grossAmount,
    payment_method: charge.methodName,
    signature_key: signWebhook(charge.orderId, 'SETTLED', charge.grossAmount),
  };

  const res = await fetch(ORDER_WEBHOOK_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Webhook delivery failed (${res.status}): ${errText}`);
  }
  return res.json();
}

const app = express();
app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ service: 'payment-service', status: 'ok', port: PORT });
});

app.post('/v1/charge', (req, res) => {
  const { orderId, invoiceId, grossAmount, methodId, methodName, customerNumber } = req.body;

  if (!orderId || !invoiceId || !grossAmount) {
    return res.status(400).json({ error: 'orderId, invoiceId, dan grossAmount wajib diisi' });
  }

  let vaNumber = null;
  if (VA_PREFIXES[methodId]) {
    const suffix = String(customerNumber || '0812345678')
      .replace(/\D/g, '')
      .slice(-8)
      .padStart(8, '0');
    vaNumber = `${VA_PREFIXES[methodId]}${suffix}`;
  }

  const charge = {
    chargeId: `CHG-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
    orderId,
    invoiceId,
    grossAmount: Number(grossAmount),
    methodId: methodId || 'qris',
    methodName: methodName || 'QRIS',
    vaNumber,
    qrString: methodId === 'qris' ? `00020101021226580016ID.CO.BAYARIN.WWW0215${invoiceId}` : null,
    status: 'PENDING',
    createdAt: new Date().toISOString(),
  };

  charges.set(orderId, charge);
  return res.status(201).json(charge);
});

app.post('/v1/simulate-pay', (req, res) => {
  const { orderId, sendDuplicate } = req.body;
  const charge = charges.get(orderId);

  if (!charge) {
    return res.status(404).json({ error: 'Sesi pembayaran tidak ditemukan' });
  }

  charge.status = 'SETTLED';
  charge.paidAt = new Date().toISOString();

  // Asynchronous webhook delivery to Order Service (Node 2)
  setTimeout(async () => {
    try {
      await dispatchWebhook(charge);
      if (sendDuplicate) {
        // Optional idempotency demonstration: send duplicate webhook 300ms later
        setTimeout(() => {
          dispatchWebhook(charge).catch((e) =>
            console.error('[payment-service] Duplicate webhook error:', e.message)
          );
        }, 300);
      }
    } catch (err) {
      console.error('[payment-service] Webhook dispatch error:', err.message);
    }
  }, 550);

  return res.json({
    message: 'Pembayaran diterima. Webhook sedang dikirim secara asinkron ke Order Service.',
    charge,
  });
});

app.listen(PORT, () => {
  console.log(`[payment-service] Running on http://localhost:${PORT}`);
});
