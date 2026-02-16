# API Usage Guide

## Setup Backend API

### 1. Install Dependencies

```bash
npm install
```

### 2. Setup Database

Jalankan migration untuk membuat tabel users:

```bash
npm run db:setup
```

### 3. Start Backend Server

```bash
npm run server
```

Server akan berjalan di `http://localhost:3001`

## API Endpoints

### Health Check
```http
GET /api/health
```

Response:
```json
{
  "status": "ok",
  "database": "connected",
  "message": "Database connected successfully"
}
```

### Register User
```http
POST /api/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123"
}
```

Response Success (201):
```json
{
  "success": true,
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com",
    "created_at": "2024-01-15T10:30:00.000Z"
  },
  "message": "Registrasi berhasil"
}
```

Response Error (400):
```json
{
  "success": false,
  "message": "Email sudah terdaftar"
}
```

### Login User
```http
POST /api/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "password123"
}
```

Response Success (200):
```json
{
  "success": true,
  "token": "token_1_1705312200000",
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com",
    "created_at": "2024-01-15T10:30:00.000Z"
  },
  "message": "Login berhasil"
}
```

Response Error (401):
```json
{
  "success": false,
  "message": "Email atau password salah"
}
```

### Get User by ID
```http
GET /api/user/:id
```

Response Success (200):
```json
{
  "success": true,
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com",
    "created_at": "2024-01-15T10:30:00.000Z",
    "updated_at": "2024-01-15T10:30:00.000Z"
  }
}
```

## Menggunakan API dari Frontend

Update `src/services/authService.js` untuk memanggil API:

```javascript
const API_URL = 'http://localhost:3001/api'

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
    return data
  } catch (error) {
    return {
      success: false,
      message: 'Terjadi kesalahan saat login'
    }
  }
}

export const register = async (name, email, password) => {
  try {
    const response = await fetch(`${API_URL}/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name, email, password }),
    })
    
    const data = await response.json()
    return data
  } catch (error) {
    return {
      success: false,
      message: 'Terjadi kesalahan saat registrasi'
    }
  }
}
```

## Testing dengan cURL

### Register
```bash
curl -X POST http://localhost:3001/api/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@example.com","password":"password123"}'
```

### Login
```bash
curl -X POST http://localhost:3001/api/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'
```

### Get User
```bash
curl http://localhost:3001/api/user/1
```

