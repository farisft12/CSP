// Share Service dengan Database PostgreSQL
// Backend service untuk file sharing functionality

import { query } from '../config/database.js'
import crypto from 'crypto'
import { hashPassword, verifyPassword } from '../utils/password.js'

/**
 * Generate unique share token
 */
const generateShareToken = () => {
  return crypto.randomBytes(32).toString('hex')
}

/**
 * Create share link for file
 */
export const createShareLink = async (fileId, userId, options = {}) => {
  try {
    // Verify file exists and belongs to user
    const fileCheck = await query(
      `SELECT id, name, user_id, is_folder FROM files WHERE id = $1 AND user_id = $2`,
      [fileId, userId]
    )

    if (fileCheck.rows.length === 0) {
      throw new Error('File tidak ditemukan atau Anda tidak memiliki akses')
    }

    const file = fileCheck.rows[0]

    // Check if share already exists for this file (optional: allow multiple shares)
    // For now, we'll create a new share each time

    // Generate unique token
    let shareToken = generateShareToken()
    let isUnique = false
    
    // Ensure token is unique
    while (!isUnique) {
      const existing = await query(
        `SELECT id FROM file_shares WHERE share_token = $1`,
        [shareToken]
      )
      if (existing.rows.length === 0) {
        isUnique = true
      } else {
        shareToken = generateShareToken()
      }
    }

    // Hash password if provided
    let passwordHash = null
    if (options.password && options.password.trim() !== '') {
      passwordHash = await hashPassword(options.password)
    }

    // Calculate expires_at
    let expiresAt = null
    if (options.expiryDays && options.expiryDays !== 'never') {
      const days = parseInt(options.expiryDays, 10)
      if (!isNaN(days) && days > 0) {
        const expiryDate = new Date()
        expiryDate.setDate(expiryDate.getDate() + days)
        expiresAt = expiryDate.toISOString()
      }
    }

    // Insert share record
    const result = await query(
      `INSERT INTO file_shares (
        file_id, shared_by, share_token, is_public, password_hash, 
        permission, expires_at, max_downloads, is_active
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, true)
      RETURNING id, file_id, shared_by, share_token, is_public, permission, 
                expires_at, max_downloads, download_count, is_active, created_at`,
      [
        fileId,
        userId,
        shareToken,
        !passwordHash, // is_public = true if no password
        passwordHash,
        options.permission || 'read',
        expiresAt,
        options.maxDownloads || null
      ]
    )

    return result.rows[0]
  } catch (error) {
    console.error('Error creating share link:', error)
    throw error
  }
}

/**
 * Get share link by token (for public access)
 */
export const getShareByToken = async (token) => {
  try {
    const result = await query(
      `SELECT fs.id, fs.file_id, fs.shared_by, fs.share_token, fs.is_public, 
              fs.password_hash, fs.permission, fs.expires_at, fs.max_downloads, 
              fs.download_count, fs.is_active, fs.created_at,
              f.name, f.size, f.mime_type, f.is_folder, f.file_path, f.path, f.full_path,
              u.name as shared_by_name
       FROM file_shares fs
       JOIN files f ON fs.file_id = f.id
       JOIN users u ON fs.shared_by = u.id
       WHERE fs.share_token = $1 AND fs.is_active = true`,
      [token]
    )

    if (result.rows.length === 0) {
      return null
    }

    const share = result.rows[0]

    // Check if expired
    if (share.expires_at && new Date(share.expires_at) < new Date()) {
      return { ...share, isExpired: true }
    }

    // Check if max downloads reached
    if (share.max_downloads && share.download_count >= share.max_downloads) {
      return { ...share, isMaxDownloadsReached: true }
    }

    return share
  } catch (error) {
    console.error('Error getting share by token:', error)
    throw error
  }
}

/**
 * Verify share password
 */
export const verifySharePassword = async (token, password) => {
  try {
    const share = await getShareByToken(token)
    
    if (!share || share.isExpired || share.isMaxDownloadsReached) {
      return false
    }

    if (!share.password_hash) {
      return true // No password required
    }

    if (!password) {
      return false
    }

    return await verifyPassword(password, share.password_hash)
  } catch (error) {
    console.error('Error verifying share password:', error)
    return false
  }
}

/**
 * Get all share links for a file
 */
export const getFileShares = async (fileId, userId) => {
  try {
    // Verify file belongs to user
    const fileCheck = await query(
      `SELECT id FROM files WHERE id = $1 AND user_id = $2`,
      [fileId, userId]
    )

    if (fileCheck.rows.length === 0) {
      throw new Error('File tidak ditemukan atau Anda tidak memiliki akses')
    }

    const result = await query(
      `SELECT id, share_token, is_public, permission, expires_at, max_downloads, 
              download_count, is_active, created_at, updated_at
       FROM file_shares
       WHERE file_id = $1 AND shared_by = $2
       ORDER BY created_at DESC`,
      [fileId, userId]
    )

    return result.rows
  } catch (error) {
    console.error('Error getting file shares:', error)
    throw error
  }
}

/**
 * Get all shares created by user
 */
export const getUserShares = async (userId) => {
  try {
    const result = await query(
      `SELECT fs.id, fs.file_id, fs.share_token, fs.is_public, fs.permission, 
              fs.expires_at, fs.max_downloads, fs.download_count, fs.is_active, 
              fs.created_at, fs.updated_at,
              f.name as file_name, f.is_folder, f.size
       FROM file_shares fs
       JOIN files f ON fs.file_id = f.id
       WHERE fs.shared_by = $1
       ORDER BY fs.created_at DESC`,
      [userId]
    )

    return result.rows
  } catch (error) {
    console.error('Error getting user shares:', error)
    throw error
  }
}

/**
 * Revoke share link (deactivate)
 */
export const revokeShare = async (shareId, userId) => {
  try {
    // Verify share belongs to user
    const shareCheck = await query(
      `SELECT id FROM file_shares WHERE id = $1 AND shared_by = $2`,
      [shareId, userId]
    )

    if (shareCheck.rows.length === 0) {
      throw new Error('Share link tidak ditemukan atau Anda tidak memiliki akses')
    }

    await query(
      `UPDATE file_shares SET is_active = false, updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
      [shareId]
    )

    return { success: true }
  } catch (error) {
    console.error('Error revoking share:', error)
    throw error
  }
}

/**
 * Increment download count for share
 */
export const incrementShareDownload = async (token) => {
  try {
    await query(
      `UPDATE file_shares 
       SET download_count = download_count + 1, updated_at = CURRENT_TIMESTAMP
       WHERE share_token = $1`,
      [token]
    )
  } catch (error) {
    console.error('Error incrementing share download:', error)
    throw error
  }
}

/**
 * Update share link settings
 */
export const updateShare = async (shareId, userId, options = {}) => {
  try {
    // Verify share belongs to user
    const shareCheck = await query(
      `SELECT id, password_hash FROM file_shares WHERE id = $1 AND shared_by = $2`,
      [shareId, userId]
    )

    if (shareCheck.rows.length === 0) {
      throw new Error('Share link tidak ditemukan atau Anda tidak memiliki akses')
    }

    const updates = []
    const values = []
    let paramIndex = 1

    // Update password if provided
    if (options.password !== undefined) {
      if (options.password && options.password.trim() !== '') {
        const passwordHash = await hashPassword(options.password)
        updates.push(`password_hash = $${paramIndex}`, `is_public = false`)
        values.push(passwordHash)
        paramIndex++
      } else {
        updates.push(`password_hash = NULL`, `is_public = true`)
      }
    }

    // Update permission
    if (options.permission) {
      updates.push(`permission = $${paramIndex}`)
      values.push(options.permission)
      paramIndex++
    }

    // Update expiry
    if (options.expiryDays !== undefined) {
      if (options.expiryDays === 'never' || !options.expiryDays) {
        updates.push(`expires_at = NULL`)
      } else {
        const days = parseInt(options.expiryDays, 10)
        if (!isNaN(days) && days > 0) {
          const expiryDate = new Date()
          expiryDate.setDate(expiryDate.getDate() + days)
          updates.push(`expires_at = $${paramIndex}`)
          values.push(expiryDate.toISOString())
          paramIndex++
        }
      }
    }

    if (updates.length === 0) {
      return { success: true }
    }

    values.push(shareId)
    const queryText = `
      UPDATE file_shares 
      SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP
      WHERE id = $${paramIndex}
      RETURNING id, share_token, is_public, permission, expires_at, max_downloads, is_active
    `

    const result = await query(queryText, values)

    return result.rows[0]
  } catch (error) {
    console.error('Error updating share:', error)
    throw error
  }
}

