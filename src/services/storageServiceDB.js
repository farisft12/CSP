// Storage Service dengan Database PostgreSQL
// Backend service untuk storage quota management

import { query } from '../config/database.js'

/**
 * Get user storage info
 */
export const getUserStorage = async (userId) => {
  try {
    const result = await query(
      `SELECT storage_quota, storage_used 
       FROM users 
       WHERE id = $1`,
      [userId]
    )

    if (result.rows.length === 0) {
      throw new Error('User tidak ditemukan')
    }

    const user = result.rows[0]
    const quota = BigInt(user.storage_quota || 10737418240) // Default 10GB
    const used = BigInt(user.storage_used || 0)
    const available = quota - used
    const percentage = Number((used * BigInt(100)) / quota)

    return {
      quota: Number(quota),
      used: Number(used),
      available: Number(available),
      percentage: Math.min(percentage, 100)
    }
  } catch (error) {
    console.error('Error getting user storage:', error)
    throw error
  }
}

/**
 * Check if user has enough storage space
 */
export const checkStorageAvailability = async (userId, requiredSize) => {
  try {
    const storage = await getUserStorage(userId)
    return storage.available >= requiredSize
  } catch (error) {
    console.error('Error checking storage availability:', error)
    return false
  }
}

/**
 * Increase storage used (when uploading file)
 */
export const increaseStorageUsed = async (userId, size) => {
  try {
    // Check availability first
    const hasSpace = await checkStorageAvailability(userId, size)
    if (!hasSpace) {
      throw new Error('Storage quota telah tercapai. Tidak dapat mengupload file ini.')
    }

    // Update storage used
    const result = await query(
      `UPDATE users 
       SET storage_used = storage_used + $1 
       WHERE id = $2
       RETURNING storage_quota, storage_used`,
      [size, userId]
    )

    if (result.rows.length === 0) {
      throw new Error('User tidak ditemukan')
    }

    const user = result.rows[0]
    const quota = BigInt(user.storage_quota || 10737418240)
    const used = BigInt(user.storage_used || 0)
    const available = quota - used
    const percentage = Number((used * BigInt(100)) / quota)

    return {
      quota: Number(quota),
      used: Number(used),
      available: Number(available),
      percentage: Math.min(percentage, 100)
    }
  } catch (error) {
    console.error('Error increasing storage used:', error)
    throw error
  }
}

/**
 * Decrease storage used (when deleting file)
 */
export const decreaseStorageUsed = async (userId, size) => {
  try {
    // Update storage used (ensure it doesn't go below 0)
    const result = await query(
      `UPDATE users 
       SET storage_used = GREATEST(storage_used - $1, 0)
       WHERE id = $2
       RETURNING storage_quota, storage_used`,
      [size, userId]
    )

    if (result.rows.length === 0) {
      throw new Error('User tidak ditemukan')
    }

    const user = result.rows[0]
    const quota = BigInt(user.storage_quota || 10737418240)
    const used = BigInt(user.storage_used || 0)
    const available = quota - used
    const percentage = Number((used * BigInt(100)) / quota)

    return {
      quota: Number(quota),
      used: Number(used),
      available: Number(available),
      percentage: Math.min(percentage, 100)
    }
  } catch (error) {
    console.error('Error decreasing storage used:', error)
    throw error
  }
}

/**
 * Recalculate storage used from actual files
 * Useful for maintenance or fixing inconsistencies
 */
export const recalculateStorageUsed = async (userId) => {
  try {
    // Sum all file sizes (excluding folders and deleted files)
    const result = await query(
      `SELECT COALESCE(SUM(size), 0) as total_size
       FROM files
       WHERE user_id = $1 AND is_folder = false AND deleted_at IS NULL`,
      [userId]
    )

    const totalSize = BigInt(result.rows[0].total_size || 0)

    // Update storage used
    const updateResult = await query(
      `UPDATE users 
       SET storage_used = $1
       WHERE id = $2
       RETURNING storage_quota, storage_used`,
      [Number(totalSize), userId]
    )

    if (updateResult.rows.length === 0) {
      throw new Error('User tidak ditemukan')
    }

    const user = updateResult.rows[0]
    const quota = BigInt(user.storage_quota || 10737418240)
    const used = BigInt(user.storage_used || 0)
    const available = quota - used
    const percentage = Number((used * BigInt(100)) / quota)

    return {
      quota: Number(quota),
      used: Number(used),
      available: Number(available),
      percentage: Math.min(percentage, 100),
      recalculated: true
    }
  } catch (error) {
    console.error('Error recalculating storage used:', error)
    throw error
  }
}

/**
 * Update storage quota for user (admin function)
 */
export const updateStorageQuota = async (userId, newQuota) => {
  try {
    const result = await query(
      `UPDATE users 
       SET storage_quota = $1
       WHERE id = $2
       RETURNING storage_quota, storage_used`,
      [newQuota, userId]
    )

    if (result.rows.length === 0) {
      throw new Error('User tidak ditemukan')
    }

    const user = result.rows[0]
    const quota = BigInt(user.storage_quota || 10737418240)
    const used = BigInt(user.storage_used || 0)
    const available = quota - used
    const percentage = Number((used * BigInt(100)) / quota)

    return {
      quota: Number(quota),
      used: Number(used),
      available: Number(available),
      percentage: Math.min(percentage, 100)
    }
  } catch (error) {
    console.error('Error updating storage quota:', error)
    throw error
  }
}

