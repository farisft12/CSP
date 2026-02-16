// Quick Access Service dengan Database PostgreSQL
// Backend service untuk Quick Access features (Shared, Recent, Starred)

import { query } from '../config/database.js'

/**
 * Get files shared with user (files shared by other users)
 */
export const getSharedWithMe = async (userId) => {
  try {
    const result = await query(
      `SELECT DISTINCT ON (f.id)
         f.id, f.name, f.path, f.full_path, f.size, f.mime_type, f.is_folder, 
         f.parent_id, f.file_url, f.deleted_at, f.created_at, f.updated_at,
         fs.shared_by, u.name as shared_by_name, fs.share_token, fs.permission,
         fs.created_at as shared_at
       FROM file_shares fs
       JOIN files f ON fs.file_id = f.id
       JOIN users u ON fs.shared_by = u.id
       WHERE fs.is_active = true 
         AND fs.shared_by != $1
         AND f.deleted_at IS NULL
         AND (fs.expires_at IS NULL OR fs.expires_at > CURRENT_TIMESTAMP)
         AND (fs.max_downloads IS NULL OR fs.download_count < fs.max_downloads)
       ORDER BY f.id, fs.created_at DESC`,
      [userId]
    )

    return result.rows
  } catch (error) {
    console.error('Error getting shared files:', error)
    throw error
  }
}

/**
 * Get recent files accessed by user
 */
export const getRecentFiles = async (userId, limit = 50) => {
  try {
    const result = await query(
      `SELECT 
         f.id, f.name, f.path, f.full_path, f.size, f.mime_type, f.is_folder,
         f.parent_id, f.file_url, f.deleted_at, f.created_at, f.updated_at,
         MAX(al.created_at) as last_accessed
       FROM activity_logs al
       JOIN files f ON al.file_id = f.id
       WHERE al.user_id = $1
         AND f.deleted_at IS NULL
         AND al.activity_type IN ('view', 'download', 'edit')
       GROUP BY f.id, f.name, f.path, f.full_path, f.size, f.mime_type, f.is_folder,
                f.parent_id, f.file_url, f.deleted_at, f.created_at, f.updated_at
       ORDER BY MAX(al.created_at) DESC
       LIMIT $2`,
      [userId, limit]
    )

    return result.rows
  } catch (error) {
    console.error('Error getting recent files:', error)
    throw error
  }
}

/**
 * Get starred files for user
 */
export const getStarredFiles = async (userId) => {
  try {
    const result = await query(
      `SELECT f.id, f.name, f.path, f.full_path, f.size, f.mime_type, f.is_folder,
              f.parent_id, f.file_url, f.deleted_at, f.created_at, f.updated_at,
              sf.created_at as starred_at
       FROM starred_files sf
       JOIN files f ON sf.file_id = f.id
       WHERE sf.user_id = $1
         AND f.deleted_at IS NULL
       ORDER BY sf.created_at DESC`,
      [userId]
    )

    return result.rows
  } catch (error) {
    console.error('Error getting starred files:', error)
    throw error
  }
}

/**
 * Star a file
 */
export const starFile = async (userId, fileId) => {
  try {
    // Check if file exists and belongs to user or is shared with user
    const fileCheck = await query(
      `SELECT id FROM files 
       WHERE id = $1 AND (user_id = $2 OR deleted_at IS NULL)`,
      [fileId, userId]
    )

    if (fileCheck.rows.length === 0) {
      throw new Error('File tidak ditemukan atau tidak memiliki akses')
    }

    // Insert star (ON CONFLICT will ignore if already starred)
    const result = await query(
      `INSERT INTO starred_files (user_id, file_id)
       VALUES ($1, $2)
       ON CONFLICT (user_id, file_id) DO NOTHING
       RETURNING id, user_id, file_id, created_at`,
      [userId, fileId]
    )

    return result.rows[0]
  } catch (error) {
    console.error('Error starring file:', error)
    throw error
  }
}

/**
 * Unstar a file
 */
export const unstarFile = async (userId, fileId) => {
  try {
    const result = await query(
      `DELETE FROM starred_files 
       WHERE user_id = $1 AND file_id = $2
       RETURNING id`,
      [userId, fileId]
    )

    return { success: result.rows.length > 0 }
  } catch (error) {
    console.error('Error unstarring file:', error)
    throw error
  }
}

/**
 * Check if file is starred
 */
export const isFileStarred = async (userId, fileId) => {
  try {
    const result = await query(
      `SELECT id FROM starred_files 
       WHERE user_id = $1 AND file_id = $2`,
      [userId, fileId]
    )

    return result.rows.length > 0
  } catch (error) {
    console.error('Error checking if file is starred:', error)
    return false
  }
}

/**
 * Log activity (for Recent files tracking)
 */
export const logActivity = async (userId, fileId, activityType = 'view', activityData = null) => {
  try {
    // Check if file exists
    const fileCheck = await query(
      `SELECT id FROM files WHERE id = $1`,
      [fileId]
    )

    if (fileCheck.rows.length === 0) {
      throw new Error('File tidak ditemukan')
    }

    // Insert activity log
    const result = await query(
      `INSERT INTO activity_logs (user_id, file_id, activity_type, activity_data)
       VALUES ($1, $2, $3, $4)
       RETURNING id, created_at`,
      [userId, fileId, activityType, activityData ? JSON.stringify(activityData) : null]
    )

    return result.rows[0]
  } catch (error) {
    console.error('Error logging activity:', error)
    throw error
  }
}

