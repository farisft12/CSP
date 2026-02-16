// Authentication Middleware
// Verify JWT token dari request header

import { verifyToken } from '../utils/jwt.js'

/**
 * Middleware untuk verify JWT token
 * Menambahkan req.user jika token valid
 */
export const authenticate = (req, res, next) => {
  try {
    // Get token dari header
    const authHeader = req.headers.authorization

    if (!authHeader) {
      return res.status(401).json({
        success: false,
        message: 'Token tidak ditemukan. Silakan login terlebih dahulu.'
      })
    }

    // Format: "Bearer <token>"
    const token = authHeader.split(' ')[1]

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Format token tidak valid'
      })
    }

    // Verify token
    const decoded = verifyToken(token)

    if (!decoded) {
      return res.status(401).json({
        success: false,
        message: 'Token tidak valid atau sudah kadaluarsa'
      })
    }

    // Attach user data ke request
    req.user = decoded

    next()
  } catch (error) {
    console.error('Auth middleware error:', error)
    return res.status(401).json({
      success: false,
      message: 'Token tidak valid'
    })
  }
}

