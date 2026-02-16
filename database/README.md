# Database Setup & Migration

## Struktur Database

### Tabel: users

| Column | Type | Description |
|--------|------|-------------|
| id | SERIAL PRIMARY KEY | Auto increment ID |
| name | VARCHAR(255) | Nama lengkap user |
| email | VARCHAR(255) UNIQUE | Email user (unique) |
| password | VARCHAR(255) | Password yang sudah di-hash |
| created_at | TIMESTAMP | Waktu user dibuat |
| updated_at | TIMESTAMP | Waktu user terakhir diupdate |

## Setup Database

### 1. Pastikan PostgreSQL sudah berjalan

### 2. Jalankan Migration

```bash
node database/setup.js
```

Script ini akan:
- Membuat tabel `users`
- Membuat index pada kolom `email`
- Membuat trigger untuk auto-update `updated_at`
- Menambahkan komentar pada tabel dan kolom

### 3. Verifikasi

Setelah migration berhasil, Anda bisa test dengan:

```bash
node src/utils/dbTest.js
```

## Manual Setup (Alternatif)

Jika ingin setup manual, jalankan SQL file langsung:

```bash
psql -U postgres -d divprokom -f database/migrations/001_create_users_table.sql
```

Atau copy-paste isi file SQL ke psql atau pgAdmin.

## Catatan

- Password disimpan dalam bentuk hash menggunakan bcrypt
- Email harus unique (tidak boleh duplikat)
- Tabel akan otomatis update `updated_at` saat ada perubahan data

