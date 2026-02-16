// Password utility untuk hash dan verify password
// Menggunakan bcryptjs (compatible dengan bcrypt, pure JavaScript)

import bcrypt from 'bcryptjs'

/**
 * Hash password menggunakan bcrypt
 * @param {string} password - Plain text password
 * @param {number} saltRounds - Number of salt rounds (default: 10)
 * @returns {Promise<string>} - Hashed password
 */
export const hashPassword = async (password, saltRounds = 10) => {
  try {
    const hashedPassword = await bcrypt.hash(password, saltRounds)
    return hashedPassword
  } catch (error) {
    console.error('Error hashing password:', error)
    throw error
  }
}

/**
 * Verify password dengan hash
 * @param {string} password - Plain text password
 * @param {string} hashedPassword - Hashed password dari database
 * @returns {Promise<boolean>} - True jika password cocok
 */
export const verifyPassword = async (password, hashedPassword) => {
  try {
    const isMatch = await bcrypt.compare(password, hashedPassword)
    return isMatch
  } catch (error) {
    console.error('Error verifying password:', error)
    return false
  }
}

