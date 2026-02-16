// JWT Utility Functions
import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'

dotenv.config()

// JWT_SECRET harus di-set di environment variables
// Jangan hardcode secret key untuk keamanan
if (!process.env.JWT_SECRET) {
  console.error('❌ Error: JWT_SECRET tidak ditemukan di environment variables')
  console.error('   Pastikan file .env sudah dikonfigurasi dengan JWT_SECRET')
  throw new Error('JWT_SECRET is required. Please set it in your .env file.')
}

const JWT_SECRET = process.env.JWT_SECRET
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d'

/**
 * Generate JWT token
 * @param {Object} payload - Data to encode in token (usually user id and email)
 * @returns {string} - JWT token
 */
export const generateToken = (payload) => {
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN
  })
}

/**
 * Verify JWT token
 * @param {string} token - JWT token to verify
 * @returns {Object|null} - Decoded token or null if invalid
 */
export const verifyToken = (token) => {
  try {
    return jwt.verify(token, JWT_SECRET)
  } catch (error) {
    return null
  }
}

/**
 * Decode JWT token without verification (for debugging)
 * @param {string} token - JWT token to decode
 * @returns {Object|null} - Decoded token or null
 */
export const decodeToken = (token) => {
  try {
    return jwt.decode(token)
  } catch (error) {
    return null
  }
}

