// Database Service - Contoh penggunaan database
// Catatan: Untuk aplikasi React frontend, koneksi database biasanya dilakukan di backend API
// File ini adalah contoh untuk digunakan di backend API (Express.js, dll)

import { query } from '../config/database.js'

/**
 * Contoh: Get all users
 */
export const getAllUsers = async () => {
  try {
    const result = await query('SELECT * FROM users ORDER BY id ASC')
    return { success: true, data: result.rows }
  } catch (error) {
    console.error('Error getting users:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Contoh: Get user by ID
 */
export const getUserById = async (id) => {
  try {
    const result = await query('SELECT * FROM users WHERE id = $1', [id])
    if (result.rows.length === 0) {
      return { success: false, error: 'User not found' }
    }
    return { success: true, data: result.rows[0] }
  } catch (error) {
    console.error('Error getting user:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Contoh: Get user by email
 */
export const getUserByEmail = async (email) => {
  try {
    const result = await query('SELECT * FROM users WHERE email = $1', [email])
    if (result.rows.length === 0) {
      return { success: false, error: 'User not found' }
    }
    return { success: true, data: result.rows[0] }
  } catch (error) {
    console.error('Error getting user by email:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Contoh: Create new user
 */
export const createUser = async (name, email, password) => {
  try {
    const result = await query(
      'INSERT INTO users (name, email, password) VALUES ($1, $2, $3) RETURNING *',
      [name, email, password]
    )
    return { success: true, data: result.rows[0] }
  } catch (error) {
    console.error('Error creating user:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Contoh: Update user
 */
export const updateUser = async (id, name, email) => {
  try {
    const result = await query(
      'UPDATE users SET name = $1, email = $2 WHERE id = $3 RETURNING *',
      [name, email, id]
    )
    if (result.rows.length === 0) {
      return { success: false, error: 'User not found' }
    }
    return { success: true, data: result.rows[0] }
  } catch (error) {
    console.error('Error updating user:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Contoh: Delete user
 */
export const deleteUser = async (id) => {
  try {
    const result = await query('DELETE FROM users WHERE id = $1 RETURNING *', [id])
    if (result.rows.length === 0) {
      return { success: false, error: 'User not found' }
    }
    return { success: true, data: result.rows[0] }
  } catch (error) {
    console.error('Error deleting user:', error)
    return { success: false, error: error.message }
  }
}

