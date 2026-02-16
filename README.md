# CSP Banjarmasin - Cloud Storage Platform

Aplikasi cloud storage modern dengan landing page, autentikasi, dan dashboard untuk mengelola file.

## Teknologi

- React 18
- Vite
- Tailwind CSS 3
- React Router DOM 6
- PostgreSQL (pg)
- dotenv

## Instalasi

1. Install dependencies:
```bash
npm install
```

2. Jalankan development server:
```bash
npm run dev
```

3. Build untuk production:
```bash
npm run build
```

## Struktur Project

```
src/
  ├── pages/
  │   ├── Landing.jsx     # Landing page
  │   ├── Login.jsx       # Halaman login
  │   ├── Register.jsx    # Halaman registrasi
  │   └── Home.jsx        # Dashboard/home page
  ├── components/
  │   ├── Navbar.jsx      # Navigation bar
  │   ├── Hero.jsx        # Hero section
  │   ├── Features.jsx    # Features section
  │   ├── Preview.jsx     # Dashboard preview
  │   ├── Footer.jsx      # Footer
  │   └── AuthLayout.jsx  # Layout untuk halaman auth
  ├── services/
  │   ├── authService.js   # Service untuk autentikasi
  │   └── dbService.js      # Service untuk operasi database
  ├── config/
  │   └── database.js      # Konfigurasi koneksi PostgreSQL
  ├── utils/
  │   └── dbTest.js        # Utility untuk test koneksi database
  ├── App.jsx             # Main component dengan routing
  ├── main.jsx            # Entry point
  └── index.css           # Global styles
```

## Fitur

### Landing Page
- ✅ Responsive design (Desktop & Mobile)
- ✅ Modern UI dengan Tailwind CSS
- ✅ Smooth scrolling navigation
- ✅ Mobile-friendly hamburger menu
- ✅ Clean dan minimalis design

### Autentikasi
- ✅ Halaman Login dengan validasi
- ✅ Halaman Register dengan validasi
- ✅ Protected routes untuk halaman yang memerlukan autentikasi
- ✅ Simulasi autentikasi (dapat diintegrasikan dengan backend)

### Dashboard
- ✅ Halaman Home/Dashboard
- ✅ Tampilan file dan folder
- ✅ Upload file dan buat folder (UI)
- ✅ Search files
- ✅ Storage info dengan progress bar
- ✅ Logout functionality

## Routing

- `/` - Landing page
- `/login` - Halaman login
- `/register` - Halaman registrasi
- `/home` - Dashboard (protected route)

## Database Setup

Aplikasi sudah dikonfigurasi untuk terhubung dengan PostgreSQL.

### Konfigurasi

File `.env` sudah dibuat dengan kredensial:
- Database: `divprokom`
- User: `postgres`
- Password: `devil9`
- Port: `5432`

### Testing Koneksi

```bash
node src/utils/dbTest.js
```

### Catatan Penting

⚠️ **Aplikasi React adalah frontend**, koneksi database tidak bisa dilakukan langsung dari browser. 

Untuk menggunakan database, Anda perlu membuat backend API (Express.js, dll) atau menggunakan serverless functions.

Lihat `DATABASE_SETUP.md` untuk informasi lengkap tentang setup database.

## Catatan

- Autentikasi saat ini menggunakan simulasi (localStorage)
- Untuk implementasi nyata, hubungkan `authService.js` dengan API backend
- Semua halaman sudah responsive dan siap digunakan
- File `.env` sudah ditambahkan ke `.gitignore` untuk keamanan

