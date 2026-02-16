# Setup Database PostgreSQL

## Konfigurasi

File `.env` sudah dikonfigurasi dengan kredensial database:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=divprokom
DB_USER=postgres
DB_PASSWORD=devil9
```

## Struktur File

- `.env` - File konfigurasi database (tidak di-commit ke git)
- `.env.example` - Template untuk konfigurasi database
- `src/config/database.js` - Konfigurasi koneksi database
- `src/services/dbService.js` - Contoh service untuk operasi database

## Testing Koneksi Database

Untuk menguji koneksi database, jalankan:

```bash
node src/utils/dbTest.js
```

## Catatan Penting

⚠️ **Aplikasi React adalah frontend**, koneksi database tidak bisa dilakukan langsung dari browser. 

Untuk menggunakan database, Anda perlu:

### Opsi 1: Backend API (Recommended)
Buat backend API menggunakan Express.js atau framework lainnya:

```javascript
// server.js (contoh dengan Express.js)
import express from 'express'
import { query } from './src/config/database.js'

const app = express()

app.get('/api/users', async (req, res) => {
  try {
    const result = await query('SELECT * FROM users')
    res.json(result.rows)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

app.listen(3000, () => {
  console.log('Server running on port 3000')
})
```

### Opsi 2: Vite API Routes
Jika menggunakan Vite dengan plugin untuk server-side, bisa membuat API routes.

### Opsi 3: Serverless Functions
Gunakan serverless functions (Vercel, Netlify, dll) untuk menghubungkan ke database.

## Contoh Query

File `src/services/dbService.js` berisi contoh-contoh operasi database:
- `getAllUsers()` - Ambil semua user
- `getUserById(id)` - Ambil user by ID
- `getUserByEmail(email)` - Ambil user by email
- `createUser(name, email, password)` - Buat user baru
- `updateUser(id, name, email)` - Update user
- `deleteUser(id)` - Hapus user

## Membuat Tabel

Contoh SQL untuk membuat tabel users:

```sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## Keamanan

- ✅ File `.env` sudah ditambahkan ke `.gitignore`
- ✅ Jangan commit file `.env` ke repository
- ✅ Gunakan `.env.example` sebagai template
- ✅ Untuk production, gunakan environment variables di hosting platform

