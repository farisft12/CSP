import {
  createShareLink,
  getShareByToken,
  verifySharePassword,
  getFileShares,
  getUserShares,
  revokeShare,
  incrementShareDownload,
  updateShare
} from '../services/shareServiceDB.js'
import { getFilePath } from '../middleware/uploadMiddleware.js'
import fs from 'fs-extra'
import path from 'path'

/**
 * Create share link for file
 * POST /api/shares
 */
export const createShare = async (req, res) => {
  try {
    const userId = req.user.id
    const { fileId, password, permission = 'read', expiryDays = 'never', maxDownloads } = req.body

    if (!fileId) {
      return res.status(400).json({
        success: false,
        message: 'File ID diperlukan'
      })
    }

    const share = await createShareLink(fileId, userId, {
      password,
      permission,
      expiryDays,
      maxDownloads: maxDownloads ? parseInt(maxDownloads, 10) : null
    })

    // Build share URL
    const baseUrl = process.env.FRONTEND_URL || req.protocol + '://' + req.get('host')
    const shareUrl = `${baseUrl}/share/${share.share_token}`

    return res.status(201).json({
      success: true,
      message: 'Share link berhasil dibuat',
      data: {
        ...share,
        shareUrl: shareUrl
      }
    })
  } catch (error) {
    console.error('Error creating share:', error)
    return res.status(500).json({
      success: false,
      message: error.message || 'Gagal membuat share link'
    })
  }
}

/**
 * Get share information by token (public access)
 * GET /api/shares/public/:token
 */
export const getPublicShare = async (req, res) => {
  try {
    const { token } = req.params
    const share = await getShareByToken(token)

    if (!share) {
      return res.status(404).json({
        success: false,
        message: 'Share link tidak ditemukan atau sudah tidak aktif'
      })
    }

    if (share.isExpired) {
      return res.status(410).json({
        success: false,
        message: 'Share link sudah kadaluarsa'
      })
    }

    if (share.isMaxDownloadsReached) {
      return res.status(403).json({
        success: false,
        message: 'Maximum downloads telah tercapai'
      })
    }

    // Don't send password hash to client
    const { password_hash, ...shareInfo } = share

    return res.status(200).json({
      success: true,
      data: {
        ...shareInfo,
        requiresPassword: !!share.password_hash
      }
    })
  } catch (error) {
    console.error('Error getting public share:', error)
    return res.status(500).json({
      success: false,
      message: error.message || 'Gagal mengambil informasi share'
    })
  }
}

/**
 * Verify share password
 * POST /api/shares/public/:token/verify
 */
export const verifySharePasswordController = async (req, res) => {
  try {
    const { token } = req.params
    const { password } = req.body

    const isValid = await verifySharePassword(token, password)

    if (!isValid) {
      return res.status(401).json({
        success: false,
        message: 'Password tidak valid'
      })
    }

    return res.status(200).json({
      success: true,
      message: 'Password valid'
    })
  } catch (error) {
    console.error('Error verifying share password:', error)
    return res.status(500).json({
      success: false,
      message: error.message || 'Gagal verifikasi password'
    })
  }
}

/**
 * Download file from share link (public access)
 * GET /api/shares/public/:token/download
 */
export const downloadSharedFile = async (req, res) => {
  try {
    const { token } = req.params
    const share = await getShareByToken(token)

    if (!share || !share.is_active) {
      return res.status(404).json({
        success: false,
        message: 'Share link tidak ditemukan atau sudah tidak aktif'
      })
    }

    if (share.isExpired) {
      return res.status(410).json({
        success: false,
        message: 'Share link sudah kadaluarsa'
      })
    }

    if (share.isMaxDownloadsReached) {
      return res.status(403).json({
        success: false,
        message: 'Maximum downloads telah tercapai'
      })
    }

    // If password protected, verify password
    if (share.password_hash) {
      const password = req.headers['x-share-password'] || req.query.password
      if (!password) {
        return res.status(401).json({
          success: false,
          message: 'Password diperlukan untuk mengakses file ini',
          requiresPassword: true
        })
      }

      const isValid = await verifyPassword(password, share.password_hash)
      if (!isValid) {
        return res.status(401).json({
          success: false,
          message: 'Password tidak valid'
        })
      }
    }

    if (share.is_folder) {
      return res.status(400).json({
        success: false,
        message: 'Tidak dapat mendownload folder'
      })
    }

    if (!share.file_path) {
      return res.status(404).json({
        success: false,
        message: 'File fisik tidak ditemukan'
      })
    }

    const filePath = getFilePath(share.shared_by, share.file_path)

    // Check if file exists
    if (!(await fs.pathExists(filePath))) {
      return res.status(404).json({
        success: false,
        message: 'File fisik tidak ditemukan di server'
      })
    }

    // Increment download count
    await incrementShareDownload(token)

    // Set headers for file download
    res.setHeader('Content-Disposition', `attachment; filename="${share.name}"`)
    res.setHeader('Content-Type', share.mime_type || 'application/octet-stream')
    res.setHeader('Content-Length', share.size)

    // Send file
    return res.sendFile(path.resolve(filePath))
  } catch (error) {
    console.error('Error downloading shared file:', error)
    return res.status(500).json({
      success: false,
      message: error.message || 'Gagal mendownload file'
    })
  }
}

/**
 * Preview file from share link (public access)
 * GET /api/shares/public/:token/preview
 */
export const previewSharedFile = async (req, res) => {
  try {
    const { token } = req.params
    const share = await getShareByToken(token)

    if (!share || !share.is_active) {
      return res.status(404).json({
        success: false,
        message: 'Share link tidak ditemukan atau sudah tidak aktif'
      })
    }

    if (share.isExpired) {
      return res.status(410).json({
        success: false,
        message: 'Share link sudah kadaluarsa'
      })
    }

    // If password protected, verify password
    if (share.password_hash) {
      const password = req.headers['x-share-password'] || req.query.password
      if (!password) {
        return res.status(401).json({
          success: false,
          message: 'Password diperlukan untuk mengakses file ini',
          requiresPassword: true
        })
      }

      const isValid = await verifyPassword(password, share.password_hash)
      if (!isValid) {
        return res.status(401).json({
          success: false,
          message: 'Password tidak valid'
        })
      }
    }

    if (share.is_folder) {
      return res.status(400).json({
        success: false,
        message: 'Tidak dapat preview folder'
      })
    }

    if (!share.file_path) {
      return res.status(404).json({
        success: false,
        message: 'File fisik tidak ditemukan'
      })
    }

    const filePath = getFilePath(share.shared_by, share.file_path)

    // Check if file exists
    if (!(await fs.pathExists(filePath))) {
      return res.status(404).json({
        success: false,
        message: 'File fisik tidak ditemukan di server'
      })
    }

    // Set headers for inline display (preview)
    res.setHeader('Content-Disposition', `inline; filename="${share.name}"`)
    res.setHeader('Content-Type', share.mime_type || 'application/octet-stream')
    res.setHeader('Content-Length', share.size)

    // Send file
    return res.sendFile(path.resolve(filePath))
  } catch (error) {
    console.error('Error previewing shared file:', error)
    return res.status(500).json({
      success: false,
      message: error.message || 'Gagal preview file'
    })
  }
}

/**
 * Get all shares for a file
 * GET /api/shares/file/:fileId
 */
export const getSharesForFile = async (req, res) => {
  try {
    const userId = req.user.id
    const fileId = parseInt(req.params.fileId)

    const shares = await getFileShares(fileId, userId)

    // Build share URLs
    const baseUrl = process.env.FRONTEND_URL || req.protocol + '://' + req.get('host')
    const sharesWithUrl = shares.map(share => ({
      ...share,
      shareUrl: `${baseUrl}/share/${share.share_token}`
    }))

    return res.status(200).json({
      success: true,
      data: sharesWithUrl
    })
  } catch (error) {
    console.error('Error getting file shares:', error)
    return res.status(500).json({
      success: false,
      message: error.message || 'Gagal mengambil share links'
    })
  }
}

/**
 * Get all shares created by user
 * GET /api/shares
 */
export const getUserSharesController = async (req, res) => {
  try {
    const userId = req.user.id

    const shares = await getUserShares(userId)

    // Build share URLs
    const baseUrl = process.env.FRONTEND_URL || req.protocol + '://' + req.get('host')
    const sharesWithUrl = shares.map(share => ({
      ...share,
      shareUrl: `${baseUrl}/share/${share.share_token}`
    }))

    return res.status(200).json({
      success: true,
      data: sharesWithUrl
    })
  } catch (error) {
    console.error('Error getting user shares:', error)
    return res.status(500).json({
      success: false,
      message: error.message || 'Gagal mengambil share links'
    })
  }
}

/**
 * Revoke share link
 * DELETE /api/shares/:shareId
 */
export const revokeShareController = async (req, res) => {
  try {
    const userId = req.user.id
    const shareId = parseInt(req.params.shareId)

    await revokeShare(shareId, userId)

    return res.status(200).json({
      success: true,
      message: 'Share link berhasil di-revoke'
    })
  } catch (error) {
    console.error('Error revoking share:', error)
    return res.status(500).json({
      success: false,
      message: error.message || 'Gagal revoke share link'
    })
  }
}

/**
 * Update share link settings
 * PUT /api/shares/:shareId
 */
export const updateShareController = async (req, res) => {
  try {
    const userId = req.user.id
    const shareId = parseInt(req.params.shareId)
    const { password, permission, expiryDays, maxDownloads } = req.body

    const share = await updateShare(shareId, userId, {
      password,
      permission,
      expiryDays,
      maxDownloads: maxDownloads ? parseInt(maxDownloads, 10) : null
    })

    // Build share URL
    const baseUrl = process.env.FRONTEND_URL || req.protocol + '://' + req.get('host')
    const shareUrl = `${baseUrl}/share/${share.share_token}`

    return res.status(200).json({
      success: true,
      message: 'Share link berhasil diupdate',
      data: {
        ...share,
        shareUrl: shareUrl
      }
    })
  } catch (error) {
    console.error('Error updating share:', error)
    return res.status(500).json({
      success: false,
      message: error.message || 'Gagal update share link'
    })
  }
}

