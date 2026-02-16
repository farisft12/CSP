import { getUserStorage, recalculateStorageUsed, updateStorageQuota } from '../services/storageServiceDB.js'
import { isAdmin } from '../middleware/adminMiddleware.js'

/**
 * Get user storage info
 * GET /api/storage
 */
export const getStorageInfo = async (req, res) => {
  try {
    const userId = req.user.id
    const storage = await getUserStorage(userId)

    return res.status(200).json({
      success: true,
      data: storage
    })
  } catch (error) {
    console.error('Error getting storage info:', error)
    return res.status(500).json({
      success: false,
      message: error.message || 'Gagal mengambil informasi storage'
    })
  }
}

/**
 * Recalculate storage used (for maintenance)
 * POST /api/storage/recalculate
 */
export const recalculateStorage = async (req, res) => {
  try {
    const userId = req.user.id
    const storage = await recalculateStorageUsed(userId)

    return res.status(200).json({
      success: true,
      message: 'Storage berhasil di-recalculate',
      data: storage
    })
  } catch (error) {
    console.error('Error recalculating storage:', error)
    return res.status(500).json({
      success: false,
      message: error.message || 'Gagal recalculate storage'
    })
  }
}

/**
 * Update storage quota (admin only)
 * PUT /api/storage/quota/:userId
 */
export const updateUserStorageQuota = async (req, res) => {
  try {
    // Check if user is admin
    await isAdmin(req, res, async () => {
      const targetUserId = parseInt(req.params.userId)
      const { quota } = req.body

      if (!quota || quota < 0) {
        return res.status(400).json({
          success: false,
          message: 'Quota harus lebih besar dari 0'
        })
      }

      const storage = await updateStorageQuota(targetUserId, quota)

      return res.status(200).json({
        success: true,
        message: 'Storage quota berhasil diupdate',
        data: storage
      })
    })
  } catch (error) {
    console.error('Error updating storage quota:', error)
    return res.status(500).json({
      success: false,
      message: error.message || 'Gagal update storage quota'
    })
  }
}

