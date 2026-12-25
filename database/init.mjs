// Membuat database `bayarin_token`, seluruh tabel, dan data awal di MySQL.
// Pemakaian:
//   npm run db:init     -> buat database + tabel + seed (aman diulang)
//   npm run db:reset    -> hapus database lalu buat ulang dari nol
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.join(__dirname, '..');

try {
  process.loadEnvFile(path.join(projectRoot, '.env.local'));
} catch {
  // .env.local opsional; konfigurasi bisa lewat environment variable
}

const fresh = process.argv.includes('--fresh');
const dbName = process.env.DB_NAME || 'bayarin_token';

const baseConfig = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  multipleStatements: true,
  charset: 'utf8mb4',
};

const schemaSql = (await readFile(path.join(__dirname, 'schema.sql'), 'utf8')).replaceAll(
  'bayarin_token',
  dbName
);
const seedSql = (await readFile(path.join(__dirname, 'seed.sql'), 'utf8')).replaceAll(
  'bayarin_token',
  dbName
);

let conn;
try {
  conn = await mysql.createConnection(baseConfig);
} catch (err) {
  console.error(`Gagal terhubung ke MySQL di ${baseConfig.host}:${baseConfig.port} sebagai '${baseConfig.user}'.`);
  console.error(`Detail: ${err.message}`);
  console.error(
    'Pastikan server MySQL/MariaDB sudah berjalan (mis. Start MySQL di XAMPP) dan kredensial di .env.local benar.'
  );
  process.exit(1);
}

try {
  if (fresh) {
    await conn.query(`DROP DATABASE IF EXISTS \`${dbName.replace(/`/g, '')}\``);
    console.log(`Database '${dbName}' lama dihapus (--fresh).`);
  }

  await conn.query(schemaSql);

  // Migrasi ringan untuk database lama: pastikan kolom bukti pembayaran ada
  const [proofCols] = await conn.query(
    `SELECT 1 FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'transactions' AND COLUMN_NAME = 'payment_proof'`,
    [dbName]
  );
  if (proofCols.length === 0) {
    await conn.query(
      'ALTER TABLE transactions ADD COLUMN payment_proof VARCHAR(255) NULL AFTER ppob_ref'
    );
    console.log('Migrasi: kolom payment_proof ditambahkan ke tabel transactions.');
  }

  await conn.query(seedSql);

  const [[counts]] = await conn.query(
    `SELECT
       (SELECT COUNT(*) FROM payment_methods)  AS payment_methods,
       (SELECT COUNT(*) FROM service_products) AS service_products,
       (SELECT COUNT(*) FROM transactions)     AS transactions,
       (SELECT COUNT(*) FROM webhook_logs)     AS webhook_logs`
  );

  console.log(`Database '${dbName}' siap di ${baseConfig.host}:${baseConfig.port}.`);
  console.log(
    `Isi: ${counts.transactions} transaksi, ${counts.payment_methods} metode pembayaran, ` +
      `${counts.service_products} produk layanan, ${counts.webhook_logs} webhook log.`
  );
} catch (err) {
  console.error(`Gagal inisialisasi database: ${err.message}`);
  process.exitCode = 1;
} finally {
  await conn.end();
}
