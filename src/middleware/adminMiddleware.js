// Admin Middleware
// Cek apakah user yang login adalah admin

import { query } from '../config/database.js'

/**
 * Middleware untuk verify bahwa user adalah admin
 * Harus digunakan setelah authenticate middleware
 */
export const isAdmin = async (req, res, next) => {
  try {
    // req.user di-set oleh authenticate middleware
    const userId = req.user.id

    // Cek role user dari database
    const result = await query(
      'SELECT id, role, is_verified FROM users WHERE id = $1',
      [userId]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User tidak ditemukan'
      })
    }

    const user = result.rows[0]

    // Cek apakah user adalah admin
    if (user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Akses ditolak. Hanya admin yang dapat mengakses endpoint ini.'
      })
    }

    // Cek apakah admin sudah diverifikasi (untuk keamanan tambahan)
    if (!user.is_verified) {
      return res.status(403).json({
        success: false,
        message: 'Akun admin belum diverifikasi'
      })
    }

    // Attach admin info ke request
    req.admin = {
      id: user.id,
      role: user.role
    }

    next()
  } catch (error) {
    console.error('Admin middleware error:', error)
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server'
    })
  }
}

