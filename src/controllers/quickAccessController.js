import {
  getSharedWithMe,
  getRecentFiles,
  getStarredFiles,
  starFile,
  unstarFile,
  isFileStarred,
  logActivity
} from '../services/quickAccessServiceDB.js'

/**
 * Get files shared with user
 * GET /api/quick-access/shared
 */
export const getSharedFiles = async (req, res) => {
  try {
    const userId = req.user.id
    const files = await getSharedWithMe(userId)

    return res.status(200).json({
      success: true,
      data: files,
      count: files.length
    })
  } catch (error) {
    console.error('Error getting shared files:', error)
    return res.status(500).json({
      success: false,
      message: error.message || 'Gagal mengambil file yang dibagikan'
    })
  }
}

/**
 * Get recent files
 * GET /api/quick-access/recent?limit=50
 */
export const getRecentFilesController = async (req, res) => {
  try {
    const userId = req.user.id
    const limit = parseInt(req.query.limit || 50, 10)

    const files = await getRecentFiles(userId, limit)

    return res.status(200).json({
      success: true,
      data: files,
      count: files.length
    })
  } catch (error) {
    console.error('Error getting recent files:', error)
    return res.status(500).json({
      success: false,
      message: error.message || 'Gagal mengambil recent files'
    })
  }
}

/**
 * Get starred files
 * GET /api/quick-access/starred
 */
export const getStarredFilesController = async (req, res) => {
  try {
    const userId = req.user.id
    const files = await getStarredFiles(userId)

    return res.status(200).json({
      success: true,
      data: files,
      count: files.length
    })
  } catch (error) {
    console.error('Error getting starred files:', error)
    return res.status(500).json({
      success: false,
      message: error.message || 'Gagal mengambil starred files'
    })
  }
}

/**
 * Star a file
 * POST /api/quick-access/star/:fileId
 */
export const starFileController = async (req, res) => {
  try {
    const userId = req.user.id
    const fileId = parseInt(req.params.fileId)

    const result = await starFile(userId, fileId)

    return res.status(200).json({
      success: true,
      message: 'File berhasil di-star',
      data: result
    })
  } catch (error) {
    console.error('Error starring file:', error)
    return res.status(500).json({
      success: false,
      message: error.message || 'Gagal star file'
    })
  }
}

/**
 * Unstar a file
 * DELETE /api/quick-access/star/:fileId
 */
export const unstarFileController = async (req, res) => {
  try {
    const userId = req.user.id
    const fileId = parseInt(req.params.fileId)

    const result = await unstarFile(userId, fileId)

    return res.status(200).json({
      success: true,
      message: 'File berhasil di-unstar',
      data: result
    })
  } catch (error) {
    console.error('Error unstarring file:', error)
    return res.status(500).json({
      success: false,
      message: error.message || 'Gagal unstar file'
    })
  }
}

/**
 * Check if file is starred
 * GET /api/quick-access/star/:fileId/check
 */
export const checkStarredStatus = async (req, res) => {
  try {
    const userId = req.user.id
    const fileId = parseInt(req.params.fileId)

    const isStarred = await isFileStarred(userId, fileId)

    return res.status(200).json({
      success: true,
      data: { isStarred }
    })
  } catch (error) {
    console.error('Error checking starred status:', error)
    return res.status(500).json({
      success: false,
      message: error.message || 'Gagal check starred status'
    })
  }
}

/**
 * Log activity (for tracking Recent files)
 * POST /api/quick-access/activity
 */
export const logActivityController = async (req, res) => {
  try {
    const userId = req.user.id
    const { fileId, activityType = 'view', activityData } = req.body

    if (!fileId) {
      return res.status(400).json({
        success: false,
        message: 'File ID diperlukan'
      })
    }

    const result = await logActivity(userId, fileId, activityType, activityData)

    return res.status(200).json({
      success: true,
      data: result
    })
  } catch (error) {
    console.error('Error logging activity:', error)
    return res.status(500).json({
      success: false,
      message: error.message || 'Gagal log activity'
    })
  }
}

