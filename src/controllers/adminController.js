// Admin Controller - Handle admin operations
import { query } from '../config/database.js'

/**
 * Get all unverified users (pending verification)
 * GET /api/admin/users/pending
 * Requires admin authentication
 */
export const getPendingUsers = async (req, res) => {
  try {
    const result = await query(
      `SELECT id, name, email, role, is_verified, created_at 
       FROM users 
       WHERE is_verified = false AND role = 'user'
       ORDER BY created_at ASC`
    )

    return res.status(200).json({
      success: true,
      count: result.rows.length,
      users: result.rows
    })
  } catch (error) {
    console.error('Get pending users error:', error)
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server'
    })
  }
}

/**
 * Get all users (for admin dashboard)
 * GET /api/admin/users
 * Requires admin authentication
 */
export const getAllUsers = async (req, res) => {
  try {
    const result = await query(
      `SELECT id, name, email, role, is_verified, verified_by, verified_at, created_at, updated_at 
       FROM users 
       ORDER BY created_at DESC`
    )

    return res.status(200).json({
      success: true,
      count: result.rows.length,
      users: result.rows
    })
  } catch (error) {
    console.error('Get all users error:', error)
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server'
    })
  }
}

/**
 * Verify user by admin
 * PUT /api/admin/users/:id/verify
 * Requires admin authentication
 */
export const verifyUser = async (req, res) => {
  try {
    const userId = parseInt(req.params.id)
    const adminId = req.admin.id

    // Validasi userId
    if (isNaN(userId)) {
      return res.status(400).json({
        success: false,
        message: 'ID user tidak valid'
      })
    }

    // Cek apakah user ada
    const userCheck = await query(
      'SELECT id, name, email, is_verified FROM users WHERE id = $1',
      [userId]
    )

    if (userCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User tidak ditemukan'
      })
    }

    const user = userCheck.rows[0]

    // Cek apakah sudah diverifikasi
    if (user.is_verified) {
      return res.status(400).json({
        success: false,
        message: 'User sudah diverifikasi sebelumnya'
      })
    }

    // Update user menjadi verified
    const result = await query(
      `UPDATE users 
       SET is_verified = true, 
           verified_by = $1, 
           verified_at = CURRENT_TIMESTAMP 
       WHERE id = $2 
       RETURNING id, name, email, role, is_verified, verified_by, verified_at, created_at`,
      [adminId, userId]
    )

    return res.status(200).json({
      success: true,
      message: `User ${user.name} (${user.email}) berhasil diverifikasi`,
      user: result.rows[0]
    })
  } catch (error) {
    console.error('Verify user error:', error)
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server'
    })
  }
}

/**
 * Reject/Unverify user (optional - untuk fitur reject)
 * PUT /api/admin/users/:id/reject
 * Requires admin authentication
 */
export const rejectUser = async (req, res) => {
  try {
    const userId = parseInt(req.params.id)

    // Validasi userId
    if (isNaN(userId)) {
      return res.status(400).json({
        success: false,
        message: 'ID user tidak valid'
      })
    }

    // Cek apakah user ada
    const userCheck = await query(
      'SELECT id, name, email FROM users WHERE id = $1',
      [userId]
    )

    if (userCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User tidak ditemukan'
      })
    }

    // Update user menjadi unverified (reset verification)
    const result = await query(
      `UPDATE users 
       SET is_verified = false, 
           verified_by = NULL, 
           verified_at = NULL 
       WHERE id = $1 
       RETURNING id, name, email, is_verified`,
      [userId]
    )

    return res.status(200).json({
      success: true,
      message: `Verifikasi user ${userCheck.rows[0].name} telah dibatalkan`,
      user: result.rows[0]
    })
  } catch (error) {
    console.error('Reject user error:', error)
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server'
    })
  }
}

