# Database MySQL — BayarIn

Skema MySQL untuk proyek **bayarin-pembayaran-token**. Database default: `bayarin_token`
(engine InnoDB, charset `utf8mb4`, kompatibel MySQL 8.x dan MariaDB 10.4+ / XAMPP).

## Isi folder

| File | Fungsi |
| --- | --- |
| `schema.sql` | `CREATE DATABASE`, 6 tabel, index, dan constraint |
| `seed.sql` | Data awal: metode pembayaran, katalog produk, 3 contoh transaksi |
| `init.mjs` | Script Node untuk menjalankan `schema.sql` + `seed.sql` (dipakai `npm run db:init`) |

## Daftar tabel

| Tabel | Isi | Dipakai oleh |
| --- | --- | --- |
| `transactions` | Order/transaksi: invoice, kategori, nominal, biaya admin, total, metode, status (`Pending` → `Dibayar` → `Berhasil`), token PLN, ref PPOB | Order Service (sudah terhubung) |
| `webhook_logs` | Jejak event/webhook per order (`ORDER_CREATED`, `CHARGE_CREATED`, `WEBHOOK_RECEIVED`, `PPOB_REQUEST`, `PPOB_FULFILLED`, `WEBHOOK_IDEMPOTENT`, dll.) | Order Service (sudah terhubung) |
| `payment_methods` | Master metode pembayaran (QRIS, BCA/Mandiri/BNI VA, GoPay, OVO, DANA) | Master |
| `service_products` | Katalog produk: nominal token PLN, tagihan internet per provider, top-up e-wallet + biaya admin | Master |
| `payment_charges` | Charge/sesi pembayaran (pengganti `Map` in-memory) | Payment Service (tabel siap, service masih in-memory) |
| `ppob_fulfillments` | Hasil pemenuhan PPOB + idempotency key (pengganti `Map` in-memory) | PPOB Service (tabel siap, service masih in-memory) |

Catatan relasi: `webhook_logs.order_id` sengaja tanpa foreign key karena log penolakan webhook
bisa tercatat untuk `order_id` yang tidak ada; `transactions.method_id` juga tanpa FK agar
input metode dari klien tidak memblokir insert order.

## Cara membuat database

Prasyarat: server MySQL/MariaDB berjalan di `127.0.0.1:3306`. Dengan XAMPP, klik **Start**
pada modul MySQL di XAMPP Control Panel.

### Opsi A — lewat npm (disarankan)

```bash
# .env.local sudah tersedia; sesuaikan DB_USER/DB_PASSWORD bila perlu
npm run db:init          # buat database + tabel + seed (aman dijalankan berulang)
npm run db:reset         # hapus database lalu buat ulang dari nol (hapus semua data!)
```

`db:init` mencetak ringkasan jumlah baris setelah selesai.

### Opsi B — lewat klien mysql / phpMyAdmin

```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed.sql
```

Atau impor `database/schema.sql` lalu `database/seed.sql` lewat phpMyAdmin.

## Konfigurasi `.env.local`

Order Service membaca variabel berikut (lihat `.env.local`):

```
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=bayarin_token
```

Jika `DB_NAME` diubah, `npm run db:init` otomatis menyesuaikan nama database di
`schema.sql`/`seed.sql`. Untuk impor manual lewat CLI, ganti nama `bayarin_token` di kedua
file SQL tersebut.

## Integrasi dengan service

- **Order Service** (`services/order-service/index.js`) sekarang memakai `mysql2/promise`
  (connection pool) menggantikan SQLite. Tabel `transactions` dan `webhook_logs` diisi dan
  dibaca langsung dari MySQL. Jalankan dengan `npm run dev` (semua service) atau
  `npm run dev:order`.
- **Payment Service** dan **PPOB Service** masih menyimpan state di memori (`Map`); tabel
  `payment_charges` dan `ppob_fulfillments` sudah disiapkan bila nanti ingin dipindahkan ke MySQL.

## Cek cepat

```sql
USE bayarin_token;
SHOW TABLES;
SELECT id, service_category, service_title, total, status FROM transactions;
SELECT * FROM webhook_logs ORDER BY id DESC LIMIT 10;
```

Atau lewat API setelah `npm run dev`:

```bash
curl http://localhost:3001/api/transactions
```
