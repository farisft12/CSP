# JWT Authentication API Documentation

## Overview

API Login menggunakan Node.js, Express.js, dan JWT (JSON Web Token) untuk autentikasi. Struktur mengikuti pola MVC (Model-View-Controller).

## Struktur MVC

```
src/
  ├── controllers/
  │   └── authController.js    # Business logic untuk authentication
  ├── routes/
  │   └── authRoutes.js        # Route definitions
  ├── middleware/
  │   └── authMiddleware.js    # JWT verification middleware
  ├── utils/
  │   └── jwt.js               # JWT helper functions
  └── config/
      └── database.js          # Database configuration
```

## Environment Variables

Pastikan file `.env` sudah dikonfigurasi:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=divprokom
DB_USER=postgres
DB_PASSWORD=devil9

NODE_ENV=development
PORT=3001

JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=7d
```

## API Endpoints

### 1. Login User

**Endpoint:** `POST /api/auth/login`

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Login berhasil",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "user@example.com",
    "created_at": "2024-01-15T10:30:00.000Z"
  }
}
```

**Error Response (401):**
```json
{
  "success": false,
  "message": "Email atau password salah"
}
```

**Error Response (400):**
```json
{
  "success": false,
  "message": "Email dan password harus diisi"
}
```

### 2. Register User

**Endpoint:** `POST /api/auth/register`

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "user@example.com",
  "password": "password123"
}
```

**Success Response (201):**
```json
{
  "success": true,
  "message": "Registrasi berhasil",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "user@example.com",
    "created_at": "2024-01-15T10:30:00.000Z"
  }
}
```

**Error Response (400):**
```json
{
  "success": false,
  "message": "Email sudah terdaftar"
}
```

### 3. Get Current User Profile (Protected)

**Endpoint:** `GET /api/auth/me`

**Headers:**
```
Authorization: Bearer <token>
```

**Success Response (200):**
```json
{
  "success": true,
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "user@example.com",
    "created_at": "2024-01-15T10:30:00.000Z",
    "updated_at": "2024-01-15T10:30:00.000Z"
  }
}
```

**Error Response (401):**
```json
{
  "success": false,
  "message": "Token tidak ditemukan. Silakan login terlebih dahulu."
}
```

## Keamanan

### JWT Token

- Token di-generate saat login/register berhasil
- Token berisi `id` dan `email` user
- Default expiration: 7 hari (dapat diubah di `.env`)
- Token harus dikirim di header: `Authorization: Bearer <token>`

### Password

- Password di-hash menggunakan bcryptjs
- Salt rounds: 10 (default)
- Password tidak pernah dikembalikan dalam response

### Validasi

- Email dan password wajib diisi
- Email harus unique (tidak boleh duplikat)
- Password minimal 6 karakter

## Testing dengan cURL

### Login
```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password123"}'
```

### Register
```bash
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"John Doe","email":"user@example.com","password":"password123"}'
```

### Get Profile (Protected)
```bash
curl -X GET http://localhost:3001/api/auth/me \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## Menggunakan di Frontend

### Update authService.js

```javascript
const API_URL = 'http://localhost:3001/api/auth'

export const login = async (email, password) => {
  try {
    const response = await fetch(`${API_URL}/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    })
    
    const data = await response.json()
    
    if (data.success && data.token) {
      // Simpan token ke localStorage
      localStorage.setItem('token', data.token)
      localStorage.setItem('user', JSON.stringify(data.user))
    }
    
    return data
  } catch (error) {
    return {
      success: false,
      message: 'Terjadi kesalahan saat login'
    }
  }
}

// Untuk request yang memerlukan authentication
export const getProfile = async () => {
  const token = localStorage.getItem('token')
  
  try {
    const response = await fetch(`${API_URL}/me`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    })
    
    return await response.json()
  } catch (error) {
    return {
      success: false,
      message: 'Terjadi kesalahan'
    }
  }
}
```

## Middleware Authentication

Untuk melindungi route, gunakan middleware `authenticate`:

```javascript
import { authenticate } from '../middleware/authMiddleware.js'

// Protected route
router.get('/protected', authenticate, (req, res) => {
  // req.user berisi data dari JWT token
  res.json({ user: req.user })
})
```

## Error Handling

Semua error dikembalikan dalam format JSON:

```json
{
  "success": false,
  "message": "Error message"
}
```

HTTP Status Codes:
- `200` - Success
- `201` - Created
- `400` - Bad Request (validation error)
- `401` - Unauthorized (invalid credentials/token)
- `404` - Not Found
- `500` - Internal Server Error

