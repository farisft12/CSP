// Auth Controller - Handle authentication logic
import { query } from '../config/database.js'
import { verifyPassword } from '../utils/password.js'
import { generateToken } from '../utils/jwt.js'

/**
 * Login user
 * POST /api/login
 */
export const login = async (req, res) => {
  try {
    const { email, password } = req.body

    // Validasi input
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email dan password harus diisi'
      })
    }

    // Cari user berdasarkan email
    const result = await query(
      'SELECT id, name, email, password, role, is_verified, created_at FROM users WHERE email = $1',
      [email]
    )

    // User tidak ditemukan
    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Email atau password salah'
      })
    }

    const user = result.rows[0]

    // Verify password
    const isPasswordValid = await verifyPassword(password, user.password)

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Email atau password salah'
      })
    }

    // Cek apakah user sudah diverifikasi oleh admin
    // PostgreSQL boolean bisa jadi true/false atau 't'/'f'
    // Pastikan is_verified adalah boolean true
    const isVerified = user.is_verified === true || user.is_verified === 't' || user.is_verified === 1
    
    console.log(`🔍 Checking verification for ${user.email}:`, {
      is_verified: user.is_verified,
      type: typeof user.is_verified,
      isVerified: isVerified
    })
    
    // Validasi: hanya user dengan is_verified = true yang bisa login
    if (!isVerified) {
      console.log(`⚠️  Login BLOCKED: User ${user.email} (ID: ${user.id}) belum diverifikasi. is_verified = ${user.is_verified}, type: ${typeof user.is_verified}`)
      
      // Return 403 Forbidden - JANGAN generate token
      return res.status(403).json({
        success: false,
        message: 'Akun Anda belum diverifikasi oleh admin. Silakan tunggu verifikasi terlebih dahulu sebelum dapat login.'
      })
    }

    console.log(`✅ Login ALLOWED: User ${user.email} (ID: ${user.id}) sudah diverifikasi (is_verified = ${user.is_verified}, type: ${typeof user.is_verified})`)

    // Generate JWT token
    const token = generateToken({
      id: user.id,
      email: user.email,
      role: user.role
    })

    // Return success response dengan token dan user data (tanpa password)
    return res.status(200).json({
      success: true,
      message: 'Login berhasil',
      token: token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        is_verified: user.is_verified,
        created_at: user.created_at
      }
    })
  } catch (error) {
    console.error('Login error:', error)
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server'
    })
  }
}

/**
 * Register user
 * POST /api/register
 */
export const register = async (req, res) => {
  try {
    const { name, email, password } = req.body

    // Validasi input
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Semua field harus diisi'
      })
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password minimal 6 karakter'
      })
    }

    // Cek apakah email sudah terdaftar
    const existingUser = await query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    )

    if (existingUser.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Email sudah terdaftar'
      })
    }

    // Hash password dan insert user (menggunakan service yang sudah ada)
    const { hashPassword } = await import('../utils/password.js')
    const hashedPassword = await hashPassword(password)

    // Insert user dengan status is_verified = false (harus diverifikasi admin dulu)
    const result = await query(
      'INSERT INTO users (name, email, password, role, is_verified) VALUES ($1, $2, $3, $4, $5) RETURNING id, name, email, role, is_verified, created_at',
      [name, email, hashedPassword, 'user', false]
    )

    const user = result.rows[0]

    // Jangan generate token, user harus menunggu verifikasi admin
    return res.status(201).json({
      success: true,
      message: 'Registrasi berhasil. Akun Anda sedang menunggu verifikasi dari admin. Anda akan dapat login setelah akun diverifikasi.',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        is_verified: user.is_verified,
        created_at: user.created_at
      }
    })
  } catch (error) {
    console.error('Register error:', error)
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server'
    })
  }
}

/**
 * Get current user profile
 * GET /api/user/me
 * Requires authentication middleware
 */
export const getProfile = async (req, res) => {
  try {
    // req.user di-set oleh authentication middleware
    const userId = req.user.id

    const result = await query(
      'SELECT id, name, email, role, is_verified, created_at, updated_at FROM users WHERE id = $1',
      [userId]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User tidak ditemukan'
      })
    }

    return res.status(200).json({
      success: true,
      user: result.rows[0]
    })
  } catch (error) {
    console.error('Get profile error:', error)
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server'
    })
  }
}

