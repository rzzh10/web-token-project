import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

try {
  process.loadEnvFile(path.join(__dirname, '..', '..', '.env.local'));
} catch {
  // .env.local opsional; fallback ke environment variable / default
}

const PORT = Number(process.env.PPOB_SERVICE_PORT || 3003);
const processedIdempotencyKeys = new Map();

function generatePlnToken() {
  const groups = [];
  for (let i = 0; i < 5; i += 1) {
    groups.push(String(Math.floor(1000 + Math.random() * 9000)));
  }
  return groups.join('-');
}

const app = express();
app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ service: 'ppob-service', status: 'ok', port: PORT });
});

app.post('/v1/fulfill', async (req, res) => {
  const {
    orderId,
    idempotencyKey,
    serviceCategory,
    serviceTitle,
    customerNumber,
    isPrepaidPln,
  } = req.body;

  if (!orderId || !serviceCategory) {
    return res.status(400).json({ error: 'orderId dan serviceCategory wajib diisi' });
  }

  // Idempotency on provider side as well
  if (idempotencyKey && processedIdempotencyKeys.has(idempotencyKey)) {
    return res.json(processedIdempotencyKeys.get(idempotencyKey));
  }

  // Simulate realistic provider processing latency
  await new Promise((r) => setTimeout(r, 250));

  const prefix =
    serviceCategory === 'Listrik PLN'
      ? 'PLN'
      : serviceCategory === 'Internet & Wi-Fi'
        ? 'ISP'
        : 'EW';

  const result = {
    orderId,
    ppobRef: `${prefix}-REF-${Math.floor(100000 + Math.random() * 900000)}`,
    serviceCategory,
    serviceTitle,
    customerNumber,
    plnToken: isPrepaidPln ? generatePlnToken() : null,
    fulfilledAt: new Date().toISOString(),
  };

  if (idempotencyKey) {
    processedIdempotencyKeys.set(idempotencyKey, result);
  }

  return res.json(result);
});

app.listen(PORT, () => {
  console.log(`[ppob-service] Running on http://localhost:${PORT}`);
});
