// Auth Service dengan Database PostgreSQL
// CATATAN: File ini untuk digunakan di BACKEND API, bukan di frontend React
// Import dan gunakan di Express.js atau backend framework lainnya

import { query } from '../config/database.js'
import { hashPassword, verifyPassword } from '../utils/password.js'

/**
 * Register user baru ke database
 * @param {string} name - Nama user
 * @param {string} email - Email user
 * @param {string} password - Plain text password
 * @returns {Promise<Object>} - Response dengan success, user, dan message
 */
export const registerUser = async (name, email, password) => {
  try {
    // Validasi input
    if (!name || !email || !password) {
      return {
        success: false,
        message: 'Semua field harus diisi'
      }
    }

    if (password.length < 6) {
      return {
        success: false,
        message: 'Password minimal 6 karakter'
      }
    }

    // Cek apakah email sudah terdaftar
    const existingUser = await query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    )

    if (existingUser.rows.length > 0) {
      return {
        success: false,
        message: 'Email sudah terdaftar'
      }
    }

    // Hash password
    const hashedPassword = await hashPassword(password)

    // Insert user ke database
    const result = await query(
      'INSERT INTO users (name, email, password) VALUES ($1, $2, $3) RETURNING id, name, email, created_at',
      [name, email, hashedPassword]
    )

    const user = result.rows[0]

    return {
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        created_at: user.created_at
      },
      message: 'Registrasi berhasil'
    }
  } catch (error) {
    console.error('Error registering user:', error)
    return {
      success: false,
      message: 'Terjadi kesalahan saat registrasi'
    }
  }
}

/**
 * Login user dengan verifikasi password
 * @param {string} email - Email user
 * @param {string} password - Plain text password
 * @returns {Promise<Object>} - Response dengan success, token, user, dan message
 */
export const loginUser = async (email, password) => {
  try {
    // Validasi input
    if (!email || !password) {
      return {
        success: false,
        message: 'Email dan password harus diisi'
      }
    }

    // Cari user berdasarkan email
    const result = await query(
      'SELECT id, name, email, password, created_at FROM users WHERE email = $1',
      [email]
    )

    if (result.rows.length === 0) {
      return {
        success: false,
        message: 'Email atau password salah'
      }
    }

    const user = result.rows[0]

    // Verify password
    const isPasswordValid = await verifyPassword(password, user.password)

    if (!isPasswordValid) {
      return {
        success: false,
        message: 'Email atau password salah'
      }
    }

    // Generate token (dalam implementasi nyata, gunakan JWT)
    const token = `token_${user.id}_${Date.now()}`

    return {
      success: true,
      token: token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        created_at: user.created_at
      },
      message: 'Login berhasil'
    }
  } catch (error) {
    console.error('Error logging in user:', error)
    return {
      success: false,
      message: 'Terjadi kesalahan saat login'
    }
  }
}

/**
 * Get user by ID
 * @param {number} userId - User ID
 * @returns {Promise<Object>} - User object atau null
 */
export const getUserById = async (userId) => {
  try {
    const result = await query(
      'SELECT id, name, email, created_at, updated_at FROM users WHERE id = $1',
      [userId]
    )

    if (result.rows.length === 0) {
      return null
    }

    return result.rows[0]
  } catch (error) {
    console.error('Error getting user by ID:', error)
    return null
  }
}

/**
 * Update user profile
 * @param {number} userId - User ID
 * @param {string} name - New name
 * @param {string} email - New email
 * @returns {Promise<Object>} - Response dengan success dan user
 */
export const updateUserProfile = async (userId, name, email) => {
  try {
    // Cek apakah email sudah digunakan user lain
    const emailCheck = await query(
      'SELECT id FROM users WHERE email = $1 AND id != $2',
      [email, userId]
    )

    if (emailCheck.rows.length > 0) {
      return {
        success: false,
        message: 'Email sudah digunakan'
      }
    }

    const result = await query(
      'UPDATE users SET name = $1, email = $2 WHERE id = $3 RETURNING id, name, email, updated_at',
      [name, email, userId]
    )

    if (result.rows.length === 0) {
      return {
        success: false,
        message: 'User tidak ditemukan'
      }
    }

    return {
      success: true,
      user: result.rows[0],
      message: 'Profile berhasil diupdate'
    }
  } catch (error) {
    console.error('Error updating user profile:', error)
    return {
      success: false,
      message: 'Terjadi kesalahan saat update profile'
    }
  }
}

/**
 * Change password
 * @param {number} userId - User ID
 * @param {string} oldPassword - Old password
 * @param {string} newPassword - New password
 * @returns {Promise<Object>} - Response dengan success dan message
 */
export const changePassword = async (userId, oldPassword, newPassword) => {
  try {
    if (newPassword.length < 6) {
      return {
        success: false,
        message: 'Password baru minimal 6 karakter'
      }
    }

    // Get current password hash
    const result = await query(
      'SELECT password FROM users WHERE id = $1',
      [userId]
    )

    if (result.rows.length === 0) {
      return {
        success: false,
        message: 'User tidak ditemukan'
      }
    }

    // Verify old password
    const isPasswordValid = await verifyPassword(oldPassword, result.rows[0].password)

    if (!isPasswordValid) {
      return {
        success: false,
        message: 'Password lama salah'
      }
    }

    // Hash new password
    const hashedPassword = await hashPassword(newPassword)

    // Update password
    await query(
      'UPDATE users SET password = $1 WHERE id = $2',
      [hashedPassword, userId]
    )

    return {
      success: true,
      message: 'Password berhasil diubah'
    }
  } catch (error) {
    console.error('Error changing password:', error)
    return {
      success: false,
      message: 'Terjadi kesalahan saat mengubah password'
    }
  }
}

