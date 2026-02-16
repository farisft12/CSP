import {
  getFiles,
  getFolderTree,
  getFileById,
  createFolder,
  createFile,
  renameFile,
  moveToTrash,
  restoreFromTrash,
  permanentDelete,
  emptyTrash,
  moveFile,
  searchFiles
} from '../services/fileServiceDB.js'
import { checkStorageAvailability } from '../services/storageServiceDB.js'
import { logActivity } from '../services/quickAccessServiceDB.js'
import { getFilePath } from '../middleware/uploadMiddleware.js'
import fs from 'fs-extra'
import path from 'path'

/**
 * Get files and folders
 * GET /api/files?path=/documents&trash=false
 */
export const listFiles = async (req, res) => {
  try {
    const userId = req.user.id
    const filePath = req.query.path || '/'
    const includeTrash = req.query.trash === 'true'

    const files = await getFiles(userId, filePath, includeTrash)

    return res.status(200).json({
      success: true,
      data: files,
      count: files.length
    })
  } catch (error) {
    console.error('Error listing files:', error)
    return res.status(500).json({
      success: false,
      message: error.message || 'Gagal mengambil daftar file'
    })
  }
}

/**
 * Get folder tree structure
 * GET /api/files/tree
 */
export const getTree = async (req, res) => {
  try {
    const userId = req.user.id
    const folders = await getFolderTree(userId)

    return res.status(200).json({
      success: true,
      data: folders
    })
  } catch (error) {
    console.error('Error getting folder tree:', error)
    return res.status(500).json({
      success: false,
      message: error.message || 'Gagal mengambil struktur folder'
    })
  }
}

/**
 * Upload file
 * POST /api/files/upload
 */
export const uploadFile = async (req, res) => {
  try {
    const userId = req.user.id
    const file = req.file

    if (!file) {
      return res.status(400).json({
        success: false,
        message: 'Tidak ada file yang diupload'
      })
    }

    const parentPath = req.body.path || '/'

    // Check storage availability before upload
    const hasSpace = await checkStorageAvailability(userId, file.size)
    if (!hasSpace) {
      // Clean up uploaded file
      try {
        const filePath = getFilePath(userId, file.filename)
        await fs.remove(filePath)
      } catch (cleanupError) {
        console.error('Error cleaning up file after storage check:', cleanupError)
      }
      
      return res.status(413).json({
        success: false,
        message: 'Storage quota telah tercapai. Tidak dapat mengupload file ini. Harap hapus beberapa file terlebih dahulu.'
      })
    }

    // Create file record in database (will automatically update storage used)
    const fileRecord = await createFile(
      userId,
      file.originalname,
      parentPath,
      file.mimetype,
      file.size,
      parentPath,
      file.filename
    )

    return res.status(201).json({
      success: true,
      message: 'File berhasil diupload',
      data: fileRecord
    })
  } catch (error) {
    console.error('Error uploading file:', error)
    
    // Clean up uploaded file if database insert fails
    if (req.file) {
      try {
        const filePath = getFilePath(req.user.id, req.file.filename)
        await fs.remove(filePath)
      } catch (cleanupError) {
        console.error('Error cleaning up file:', cleanupError)
      }
    }

    return res.status(500).json({
      success: false,
      message: error.message || 'Gagal mengupload file'
    })
  }
}

/**
 * Create folder
 * POST /api/files/folder
 */
export const createFolderController = async (req, res) => {
  try {
    const userId = req.user.id
    const { name, path: parentPath = '/' } = req.body

    if (!name || name.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Nama folder tidak boleh kosong'
      })
    }

    const folder = await createFolder(userId, name, parentPath)

    return res.status(201).json({
      success: true,
      message: 'Folder berhasil dibuat',
      data: folder
    })
  } catch (error) {
    console.error('Error creating folder:', error)
    return res.status(500).json({
      success: false,
      message: error.message || 'Gagal membuat folder'
    })
  }
}

/**
 * Rename file or folder
 * PUT /api/files/:id/rename
 */
export const renameFileController = async (req, res) => {
  try {
    const userId = req.user.id
    const fileId = parseInt(req.params.id)
    const { name } = req.body

    if (!name || name.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Nama tidak boleh kosong'
      })
    }

    const updatedFile = await renameFile(fileId, userId, name)

    return res.status(200).json({
      success: true,
      message: 'File berhasil diubah namanya',
      data: updatedFile
    })
  } catch (error) {
    console.error('Error renaming file:', error)
    return res.status(500).json({
      success: false,
      message: error.message || 'Gagal mengubah nama file'
    })
  }
}

/**
 * Move file to trash (soft delete)
 * DELETE /api/files/:id
 */
export const deleteFile = async (req, res) => {
  try {
    const userId = req.user.id
    const fileId = parseInt(req.params.id)

    const deletedFile = await moveToTrash(fileId, userId)

    return res.status(200).json({
      success: true,
      message: 'File berhasil dipindahkan ke trash',
      data: deletedFile
    })
  } catch (error) {
    console.error('Error deleting file:', error)
    return res.status(500).json({
      success: false,
      message: error.message || 'Gagal menghapus file'
    })
  }
}

/**
 * Restore file from trash
 * POST /api/files/:id/restore
 */
export const restoreFile = async (req, res) => {
  try {
    const userId = req.user.id
    const fileId = parseInt(req.params.id)

    const restoredFile = await restoreFromTrash(fileId, userId)

    return res.status(200).json({
      success: true,
      message: 'File berhasil dipulihkan',
      data: restoredFile
    })
  } catch (error) {
    console.error('Error restoring file:', error)
    return res.status(500).json({
      success: false,
      message: error.message || 'Gagal memulihkan file'
    })
  }
}

/**
 * Permanently delete file
 * DELETE /api/files/:id/permanent
 */
export const permanentDeleteFile = async (req, res) => {
  try {
    const userId = req.user.id
    const fileId = parseInt(req.params.id)

    await permanentDelete(fileId, userId)

    return res.status(200).json({
      success: true,
      message: 'File berhasil dihapus permanen'
    })
  } catch (error) {
    console.error('Error permanently deleting file:', error)
    return res.status(500).json({
      success: false,
      message: error.message || 'Gagal menghapus file permanen'
    })
  }
}

/**
 * Empty trash
 * DELETE /api/files/trash/empty
 */
export const emptyTrashController = async (req, res) => {
  try {
    const userId = req.user.id

    const result = await emptyTrash(userId)

    return res.status(200).json({
      success: true,
      message: `Trash berhasil dikosongkan (${result.deletedCount} file dihapus)`,
      deletedCount: result.deletedCount
    })
  } catch (error) {
    console.error('Error emptying trash:', error)
    return res.status(500).json({
      success: false,
      message: error.message || 'Gagal mengosongkan trash'
    })
  }
}

/**
 * Move file to another folder
 * POST /api/files/:id/move
 */
export const moveFileController = async (req, res) => {
  try {
    const userId = req.user.id
    const fileId = parseInt(req.params.id)
    const { path: newParentPath } = req.body

    if (!newParentPath) {
      return res.status(400).json({
        success: false,
        message: 'Path tujuan tidak boleh kosong'
      })
    }

    const movedFile = await moveFile(fileId, userId, newParentPath)

    return res.status(200).json({
      success: true,
      message: 'File berhasil dipindahkan',
      data: movedFile
    })
  } catch (error) {
    console.error('Error moving file:', error)
    return res.status(500).json({
      success: false,
      message: error.message || 'Gagal memindahkan file'
    })
  }
}

/**
 * Preview file (inline display)
 * GET /api/files/:id/preview
 */
export const previewFile = async (req, res) => {
  try {
    const userId = req.user.id
    const fileId = parseInt(req.params.id)

    const file = await getFileById(fileId, userId)

    if (!file) {
      return res.status(404).json({
        success: false,
        message: 'File tidak ditemukan'
      })
    }

    if (file.is_folder) {
      return res.status(400).json({
        success: false,
        message: 'Tidak dapat preview folder'
      })
    }

    if (file.deleted_at) {
      return res.status(400).json({
        success: false,
        message: 'Tidak dapat preview file yang berada di trash'
      })
    }

    if (!file.file_path) {
      return res.status(404).json({
        success: false,
        message: 'File fisik tidak ditemukan'
      })
    }

    const filePath = getFilePath(userId, file.file_path)

    // Check if file exists
    if (!(await fs.pathExists(filePath))) {
      return res.status(404).json({
        success: false,
        message: 'File fisik tidak ditemukan di server'
      })
    }

    // Log activity for Recent files tracking
    try {
      await logActivity(userId, fileId, 'view')
    } catch (logError) {
      console.error('Error logging activity:', logError)
      // Don't fail the request if logging fails
    }

    // Set headers for inline display (preview)
    res.setHeader('Content-Disposition', `inline; filename="${file.name}"`)
    res.setHeader('Content-Type', file.mime_type || 'application/octet-stream')
    res.setHeader('Content-Length', file.size)

    // Send file
    return res.sendFile(path.resolve(filePath))
  } catch (error) {
    console.error('Error previewing file:', error)
    return res.status(500).json({
      success: false,
      message: error.message || 'Gagal preview file'
    })
  }
}

/**
 * Download file
 * GET /api/files/:id/download
 */
export const downloadFile = async (req, res) => {
  try {
    const userId = req.user.id
    const fileId = parseInt(req.params.id)

    const file = await getFileById(fileId, userId)

    if (!file) {
      return res.status(404).json({
        success: false,
        message: 'File tidak ditemukan'
      })
    }

    if (file.is_folder) {
      return res.status(400).json({
        success: false,
        message: 'Tidak dapat mendownload folder'
      })
    }

    if (file.deleted_at) {
      return res.status(400).json({
        success: false,
        message: 'Tidak dapat mendownload file yang berada di trash'
      })
    }

    if (!file.file_path) {
      return res.status(404).json({
        success: false,
        message: 'File fisik tidak ditemukan'
      })
    }

    const filePath = getFilePath(userId, file.file_path)

    // Check if file exists
    if (!(await fs.pathExists(filePath))) {
      return res.status(404).json({
        success: false,
        message: 'File fisik tidak ditemukan di server'
      })
    }

    // Log activity for Recent files tracking
    try {
      await logActivity(userId, fileId, 'download')
    } catch (logError) {
      console.error('Error logging activity:', logError)
      // Don't fail the request if logging fails
    }

    // Set headers for file download
    res.setHeader('Content-Disposition', `attachment; filename="${file.name}"`)
    res.setHeader('Content-Type', file.mime_type || 'application/octet-stream')
    res.setHeader('Content-Length', file.size)

    // Send file
    return res.sendFile(path.resolve(filePath))
  } catch (error) {
    console.error('Error downloading file:', error)
    return res.status(500).json({
      success: false,
      message: error.message || 'Gagal mendownload file'
    })
  }
}

/**
 * Search files
 * GET /api/files/search?query=test&mimeType=image/&sortBy=name&sortOrder=asc
 */
export const searchFilesController = async (req, res) => {
  try {
    const userId = req.user.id
    const {
      query: searchQuery,
      mimeType,
      fileType,
      includeTrash = 'false',
      sortBy = 'name',
      sortOrder = 'asc',
      limit = '100',
      offset = '0'
    } = req.query

    const searchOptions = {
      query: searchQuery,
      mimeType: mimeType || null,
      fileType: fileType || null,
      includeTrash: includeTrash === 'true',
      sortBy: sortBy || 'name',
      sortOrder: sortOrder || 'asc',
      limit: parseInt(limit, 10) || 100,
      offset: parseInt(offset, 10) || 0
    }

    const result = await searchFiles(userId, searchOptions)

    return res.status(200).json({
      success: true,
      data: result.files,
      pagination: {
        total: result.total,
        limit: result.limit,
        offset: result.offset,
        hasMore: result.offset + result.files.length < result.total
      }
    })
  } catch (error) {
    console.error('Error searching files:', error)
    return res.status(500).json({
      success: false,
      message: error.message || 'Gagal mencari file'
    })
  }
}

/**
 * Get file details
 * GET /api/files/:id
 */
export const getFileDetails = async (req, res) => {
  try {
    const userId = req.user.id
    const fileId = parseInt(req.params.id)

    const file = await getFileById(fileId, userId)

    if (!file) {
      return res.status(404).json({
        success: false,
        message: 'File tidak ditemukan'
      })
    }

    return res.status(200).json({
      success: true,
      data: file
    })
  } catch (error) {
    console.error('Error getting file details:', error)
    return res.status(500).json({
      success: false,
      message: error.message || 'Gagal mengambil detail file'
    })
  }
}

