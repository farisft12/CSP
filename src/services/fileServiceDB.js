// File Service dengan Database PostgreSQL
// CATATAN: File ini untuk digunakan di BACKEND API, bukan di frontend React
// Import dan gunakan di Express.js atau backend framework lainnya

import { query } from '../config/database.js'
import path from 'path'
import fs from 'fs-extra'
import { getFilePath, getUploadPath } from '../middleware/uploadMiddleware.js'
import { increaseStorageUsed, decreaseStorageUsed, checkStorageAvailability } from './storageServiceDB.js'

/**
 * Build full path from path segments
 */
const buildFullPath = (parentPath, name) => {
  if (parentPath === '/') {
    return `/${name}`
  }
  return `${parentPath}/${name}`
}

/**
 * Get files by user and path
 */
export const getFiles = async (userId, filePath = '/', includeTrash = false) => {
  try {
    if (includeTrash) {
      // Get trash files
      const result = await query(
        `SELECT id, name, path, full_path, size, mime_type, is_folder, parent_id, 
                file_url, deleted_at, created_at, updated_at
         FROM files 
         WHERE user_id = $1 AND deleted_at IS NOT NULL
         ORDER BY deleted_at DESC`,
        [userId]
      )
      return result.rows
    } else {
      // Get active files (not in trash)
      const result = await query(
        `SELECT id, name, path, full_path, size, mime_type, is_folder, parent_id, 
                file_url, deleted_at, created_at, updated_at
         FROM files 
         WHERE user_id = $1 AND path = $2 AND deleted_at IS NULL
         ORDER BY is_folder DESC, name ASC`,
        [userId, filePath]
      )
      return result.rows
    }
  } catch (error) {
    console.error('Error getting files:', error)
    throw error
  }
}

/**
 * Get folder tree structure
 */
export const getFolderTree = async (userId) => {
  try {
    const result = await query(
      `SELECT id, name, path, full_path, parent_id
       FROM files 
       WHERE user_id = $1 AND is_folder = true AND deleted_at IS NULL
       ORDER BY full_path ASC`,
      [userId]
    )
    return result.rows
  } catch (error) {
    console.error('Error getting folder tree:', error)
    throw error
  }
}

/**
 * Get file by ID
 */
export const getFileById = async (fileId, userId) => {
  try {
    const result = await query(
      `SELECT id, name, path, full_path, size, mime_type, is_folder, parent_id, 
              file_url, file_path, deleted_at, created_at, updated_at
       FROM files 
       WHERE id = $1 AND user_id = $2`,
      [fileId, userId]
    )
    
    if (result.rows.length === 0) {
      return null
    }
    
    return result.rows[0]
  } catch (error) {
    console.error('Error getting file by ID:', error)
    throw error
  }
}

/**
 * Create folder
 */
export const createFolder = async (userId, folderName, parentPath = '/') => {
  try {
    // Validate folder name
    if (!folderName || folderName.trim() === '') {
      throw new Error('Nama folder tidak boleh kosong')
    }

    const sanitizedName = folderName.trim()
    
    // Check for invalid characters
    if (sanitizedName.includes('/') || sanitizedName.includes('\\')) {
      throw new Error('Nama folder tidak boleh mengandung karakter / atau \\')
    }

    // Check if folder with same name already exists in the same path
    const existing = await query(
      `SELECT id FROM files 
       WHERE user_id = $1 AND name = $2 AND path = $3 AND is_folder = true AND deleted_at IS NULL`,
      [userId, sanitizedName, parentPath]
    )

    if (existing.rows.length > 0) {
      throw new Error('Folder dengan nama yang sama sudah ada di lokasi ini')
    }

    // Build full path
    const fullPath = buildFullPath(parentPath, sanitizedName)

    // Get parent folder ID if parent is not root
    let parentId = null
    if (parentPath !== '/') {
      const parentResult = await query(
        `SELECT id FROM files 
         WHERE user_id = $1 AND full_path = $2 AND is_folder = true AND deleted_at IS NULL`,
        [userId, parentPath]
      )
      if (parentResult.rows.length > 0) {
        parentId = parentResult.rows[0].id
      }
    }

    // Insert folder
    const result = await query(
      `INSERT INTO files (user_id, name, path, full_path, is_folder, parent_id, size)
       VALUES ($1, $2, $3, $4, true, $5, 0)
       RETURNING id, name, path, full_path, size, mime_type, is_folder, parent_id, 
                 file_url, deleted_at, created_at, updated_at`,
      [userId, sanitizedName, parentPath, fullPath, parentId]
    )

    return result.rows[0]
  } catch (error) {
    console.error('Error creating folder:', error)
    throw error
  }
}

/**
 * Create file record
 */
export const createFile = async (userId, fileName, filePath, mimeType, size, parentPath = '/', storedFilename) => {
  try {
    const fullPath = buildFullPath(parentPath, fileName)
    
    // Get parent folder ID if parent is not root
    let parentId = null
    if (parentPath !== '/') {
      const parentResult = await query(
        `SELECT id FROM files 
         WHERE user_id = $1 AND full_path = $2 AND is_folder = true AND deleted_at IS NULL`,
        [userId, parentPath]
      )
      if (parentResult.rows.length > 0) {
        parentId = parentResult.rows[0].id
      }
    }

    // Build file URL (relative path for now)
    const fileUrl = `/api/files/${userId}/${storedFilename}`

    // Insert file record
    const result = await query(
      `INSERT INTO files (user_id, name, path, full_path, size, mime_type, is_folder, parent_id, file_url, file_path)
       VALUES ($1, $2, $3, $4, $5, $6, false, $7, $8, $9)
       RETURNING id, name, path, full_path, size, mime_type, is_folder, parent_id, 
                 file_url, file_path, deleted_at, created_at, updated_at`,
      [userId, fileName, parentPath, fullPath, size, mimeType, parentId, fileUrl, storedFilename]
    )

    // Update storage used
    await increaseStorageUsed(userId, size)

    return result.rows[0]
  } catch (error) {
    console.error('Error creating file record:', error)
    throw error
  }
}

/**
 * Rename file or folder
 */
export const renameFile = async (fileId, userId, newName) => {
  try {
    if (!newName || newName.trim() === '') {
      throw new Error('Nama tidak boleh kosong')
    }

    const sanitizedName = newName.trim()
    
    // Check for invalid characters
    if (sanitizedName.includes('/') || sanitizedName.includes('\\')) {
      throw new Error('Nama tidak boleh mengandung karakter / atau \\')
    }

    // Get current file
    const file = await getFileById(fileId, userId)
    if (!file) {
      throw new Error('File tidak ditemukan')
    }

    // Check if name already exists in same location
    const existing = await query(
      `SELECT id FROM files 
       WHERE user_id = $1 AND name = $2 AND path = $3 AND id != $4 AND deleted_at IS NULL`,
      [userId, sanitizedName, file.path, fileId]
    )

    if (existing.rows.length > 0) {
      throw new Error('File dengan nama yang sama sudah ada di lokasi ini')
    }

    // Build new full path
    const newFullPath = buildFullPath(file.path, sanitizedName)

    // Update file name and full path
    const result = await query(
      `UPDATE files 
       SET name = $1, full_path = $2, updated_at = CURRENT_TIMESTAMP
       WHERE id = $3 AND user_id = $4
       RETURNING id, name, path, full_path, size, mime_type, is_folder, parent_id, 
                 file_url, file_path, deleted_at, created_at, updated_at`,
      [sanitizedName, newFullPath, fileId, userId]
    )

    // If it's a folder, update children full_path recursively
    if (file.is_folder) {
      await updateChildrenPaths(userId, file.full_path, newFullPath)
    }

    return result.rows[0]
  } catch (error) {
    console.error('Error renaming file:', error)
    throw error
  }
}

/**
 * Update children paths when parent folder is renamed
 */
const updateChildrenPaths = async (userId, oldParentPath, newParentPath) => {
  try {
    // Get all children
    const children = await query(
      `SELECT id, name, full_path FROM files 
       WHERE user_id = $1 AND full_path LIKE $2 || '%' AND deleted_at IS NULL`,
      [userId, oldParentPath]
    )

    // Update each child's full_path
    for (const child of children.rows) {
      const newChildPath = child.full_path.replace(oldParentPath, newParentPath)
      await query(
        `UPDATE files SET full_path = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`,
        [newChildPath, child.id]
      )
    }
  } catch (error) {
    console.error('Error updating children paths:', error)
    throw error
  }
}

/**
 * Move file to trash (soft delete)
 */
export const moveToTrash = async (fileId, userId) => {
  try {
    const file = await getFileById(fileId, userId)
    if (!file) {
      throw new Error('File tidak ditemukan')
    }

    if (file.deleted_at) {
      throw new Error('File sudah berada di trash')
    }

    // Calculate total size to decrease (including children if folder)
    let totalSizeToDecrease = 0
    if (!file.is_folder) {
      totalSizeToDecrease = parseInt(file.size || 0, 10)
    } else {
      // Calculate total size of all children files
      const childrenResult = await query(
        `SELECT COALESCE(SUM(size), 0) as total_size
         FROM files
         WHERE user_id = $1 AND full_path LIKE $2 || '/%' AND is_folder = false AND deleted_at IS NULL`,
        [userId, file.full_path]
      )
      totalSizeToDecrease = parseInt(childrenResult.rows[0].total_size || 0, 10)
    }

    // Soft delete - set deleted_at
    const result = await query(
      `UPDATE files 
       SET deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND user_id = $2
       RETURNING id, name, path, full_path, size, mime_type, is_folder, parent_id, 
                 file_url, file_path, deleted_at, created_at, updated_at`,
      [fileId, userId]
    )

    // If it's a folder, also move children to trash
    if (file.is_folder) {
      await moveChildrenToTrash(userId, file.full_path)
    }

    // Decrease storage used (files in trash don't count towards quota)
    if (totalSizeToDecrease > 0) {
      await decreaseStorageUsed(userId, totalSizeToDecrease)
    }

    return result.rows[0]
  } catch (error) {
    console.error('Error moving file to trash:', error)
    throw error
  }
}

/**
 * Move children to trash when parent folder is deleted
 */
const moveChildrenToTrash = async (userId, parentFullPath) => {
  try {
    await query(
      `UPDATE files 
       SET deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
       WHERE user_id = $1 AND full_path LIKE $2 || '/%' AND deleted_at IS NULL`,
      [userId, parentFullPath]
    )
  } catch (error) {
    console.error('Error moving children to trash:', error)
    throw error
  }
}

/**
 * Restore file from trash
 */
export const restoreFromTrash = async (fileId, userId) => {
  try {
    const file = await getFileById(fileId, userId)
    if (!file) {
      throw new Error('File tidak ditemukan')
    }

    if (!file.deleted_at) {
      throw new Error('File tidak berada di trash')
    }

    // Calculate total size to restore (including children if folder)
    let totalSizeToRestore = 0
    if (!file.is_folder) {
      totalSizeToRestore = parseInt(file.size || 0, 10)
    } else {
      // Calculate total size of all children files
      const childrenResult = await query(
        `SELECT COALESCE(SUM(size), 0) as total_size
         FROM files
         WHERE user_id = $1 AND full_path LIKE $2 || '/%' AND is_folder = false AND deleted_at IS NOT NULL`,
        [userId, file.full_path]
      )
      totalSizeToRestore = parseInt(childrenResult.rows[0].total_size || 0, 10)
    }

    // Check storage availability before restoring
    const hasSpace = await checkStorageAvailability(userId, totalSizeToRestore)
    if (!hasSpace) {
      throw new Error('Storage quota tidak mencukupi untuk memulihkan file ini. Harap hapus beberapa file terlebih dahulu.')
    }

    // Check if original location still exists and doesn't have conflicting name
    const existing = await query(
      `SELECT id FROM files 
       WHERE user_id = $1 AND name = $2 AND path = $3 AND id != $4 AND deleted_at IS NULL`,
      [userId, file.name, file.path, fileId]
    )

    if (existing.rows.length > 0) {
      throw new Error('File dengan nama yang sama sudah ada di lokasi asal. Harap rename terlebih dahulu.')
    }

    // Restore - clear deleted_at
    const result = await query(
      `UPDATE files 
       SET deleted_at = NULL, updated_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND user_id = $2
       RETURNING id, name, path, full_path, size, mime_type, is_folder, parent_id, 
                 file_url, file_path, deleted_at, created_at, updated_at`,
      [fileId, userId]
    )

    // If it's a folder, also restore children
    if (file.is_folder) {
      await restoreChildrenFromTrash(userId, file.full_path)
    }

    // Increase storage used (files restored from trash count towards quota)
    if (totalSizeToRestore > 0) {
      await increaseStorageUsed(userId, totalSizeToRestore)
    }

    return result.rows[0]
  } catch (error) {
    console.error('Error restoring file from trash:', error)
    throw error
  }
}

/**
 * Restore children from trash when parent folder is restored
 */
const restoreChildrenFromTrash = async (userId, parentFullPath) => {
  try {
    await query(
      `UPDATE files 
       SET deleted_at = NULL, updated_at = CURRENT_TIMESTAMP
       WHERE user_id = $1 AND full_path LIKE $2 || '/%' AND deleted_at IS NOT NULL`,
      [userId, parentFullPath]
    )
  } catch (error) {
    console.error('Error restoring children from trash:', error)
    throw error
  }
}

/**
 * Permanently delete file
 */
export const permanentDelete = async (fileId, userId) => {
  try {
    const file = await getFileById(fileId, userId)
    if (!file) {
      throw new Error('File tidak ditemukan')
    }

    // Delete physical file if it exists
    if (file.file_path && !file.is_folder) {
      const physicalPath = getFilePath(userId, file.file_path)
      try {
        await fs.remove(physicalPath)
      } catch (error) {
        console.error('Error deleting physical file:', error)
        // Continue even if physical file deletion fails
      }
    }

    // If it's a folder, delete children recursively
    if (file.is_folder) {
      await permanentDeleteChildren(userId, file.full_path)
    }

    // Delete from database
    await query(
      `DELETE FROM files WHERE id = $1 AND user_id = $2`,
      [fileId, userId]
    )

    return { success: true }
  } catch (error) {
    console.error('Error permanently deleting file:', error)
    throw error
  }
}

/**
 * Permanently delete children files
 */
const permanentDeleteChildren = async (userId, parentFullPath) => {
  try {
    // Get all children
    const children = await query(
      `SELECT id, file_path, is_folder FROM files 
       WHERE user_id = $1 AND full_path LIKE $2 || '/%'`,
      [userId, parentFullPath]
    )

    // Delete physical files
    for (const child of children.rows) {
      if (child.file_path && !child.is_folder) {
        const physicalPath = getFilePath(userId, child.file_path)
        try {
          await fs.remove(physicalPath)
        } catch (error) {
          console.error('Error deleting physical file:', error)
        }
      }
    }

    // Delete from database
    await query(
      `DELETE FROM files WHERE user_id = $1 AND full_path LIKE $2 || '/%'`,
      [userId, parentFullPath]
    )
  } catch (error) {
    console.error('Error permanently deleting children:', error)
    throw error
  }
}

/**
 * Empty trash (permanently delete all trash files)
 */
export const emptyTrash = async (userId) => {
  try {
    // Get all trash files
    const trashFiles = await query(
      `SELECT id, file_path, is_folder, full_path FROM files 
       WHERE user_id = $1 AND deleted_at IS NOT NULL`,
      [userId]
    )

    // Delete physical files
    for (const file of trashFiles.rows) {
      if (file.file_path && !file.is_folder) {
        const physicalPath = getFilePath(userId, file.file_path)
        try {
          await fs.remove(physicalPath)
        } catch (error) {
          console.error('Error deleting physical file:', error)
        }
      }
    }

    // Delete from database
    await query(
      `DELETE FROM files WHERE user_id = $1 AND deleted_at IS NOT NULL`,
      [userId]
    )

    return { success: true, deletedCount: trashFiles.rows.length }
  } catch (error) {
    console.error('Error emptying trash:', error)
    throw error
  }
}

/**
 * Move file to another folder
 */
export const moveFile = async (fileId, userId, newParentPath) => {
  try {
    const file = await getFileById(fileId, userId)
    if (!file) {
      throw new Error('File tidak ditemukan')
    }

    if (file.deleted_at) {
      throw new Error('Tidak dapat memindahkan file yang berada di trash')
    }

    // Verify new parent path exists and is a folder
    if (newParentPath !== '/') {
      const parentResult = await query(
        `SELECT id, is_folder FROM files 
         WHERE user_id = $1 AND full_path = $2 AND deleted_at IS NULL`,
        [userId, newParentPath]
      )
      
      if (parentResult.rows.length === 0) {
        throw new Error('Folder tujuan tidak ditemukan')
      }
      
      if (!parentResult.rows[0].is_folder) {
        throw new Error('Tujuan harus berupa folder')
      }
    }

    // Check if file with same name already exists in destination
    const existing = await query(
      `SELECT id FROM files 
       WHERE user_id = $1 AND name = $2 AND path = $3 AND id != $4 AND deleted_at IS NULL`,
      [userId, file.name, newParentPath, fileId]
    )

    if (existing.rows.length > 0) {
      throw new Error('File dengan nama yang sama sudah ada di folder tujuan')
    }

    // Get new parent ID
    let newParentId = null
    if (newParentPath !== '/') {
      const parentResult = await query(
        `SELECT id FROM files 
         WHERE user_id = $1 AND full_path = $2 AND is_folder = true AND deleted_at IS NULL`,
        [userId, newParentPath]
      )
      if (parentResult.rows.length > 0) {
        newParentId = parentResult.rows[0].id
      }
    }

    // Build new full path
    const newFullPath = buildFullPath(newParentPath, file.name)
    const oldFullPath = file.full_path

    // Update file
    const result = await query(
      `UPDATE files 
       SET path = $1, full_path = $2, parent_id = $3, updated_at = CURRENT_TIMESTAMP
       WHERE id = $4 AND user_id = $5
       RETURNING id, name, path, full_path, size, mime_type, is_folder, parent_id, 
                 file_url, file_path, deleted_at, created_at, updated_at`,
      [newParentPath, newFullPath, newParentId, fileId, userId]
    )

    // If it's a folder, update children paths
    if (file.is_folder) {
      await updateChildrenPathsAfterMove(userId, oldFullPath, newFullPath)
    }

    return result.rows[0]
  } catch (error) {
    console.error('Error moving file:', error)
    throw error
  }
}

/**
 * Update children paths when parent folder is moved
 */
const updateChildrenPathsAfterMove = async (userId, oldParentPath, newParentPath) => {
  try {
    // Get all children
    const children = await query(
      `SELECT id, name, full_path FROM files 
       WHERE user_id = $1 AND full_path LIKE $2 || '/%' AND deleted_at IS NULL`,
      [userId, oldParentPath]
    )

    // Update each child's path and full_path
    for (const child of children.rows) {
      const relativePath = child.full_path.substring(oldParentPath.length + 1)
      const newChildFullPath = `${newParentPath}/${relativePath}`
      const newChildPath = newParentPath // Or calculate from full_path
      
      await query(
        `UPDATE files SET path = $1, full_path = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3`,
        [newChildPath, newChildFullPath, child.id]
      )
    }
  } catch (error) {
    console.error('Error updating children paths after move:', error)
    throw error
  }
}

/**
 * Search files by name, mime type, and other filters
 * @param {number} userId - User ID
 * @param {Object} searchOptions - Search options
 * @param {string} searchOptions.query - Search query (file name)
 * @param {string} searchOptions.mimeType - Filter by mime type (e.g., 'image/', 'video/', 'application/pdf')
 * @param {string} searchOptions.fileType - Filter by file type ('file' or 'folder')
 * @param {boolean} searchOptions.includeTrash - Include files in trash
 * @param {string} searchOptions.sortBy - Sort by field ('name', 'size', 'created_at', 'updated_at')
 * @param {string} searchOptions.sortOrder - Sort order ('asc' or 'desc')
 * @param {number} searchOptions.limit - Limit results (default: 100)
 * @param {number} searchOptions.offset - Offset for pagination (default: 0)
 */
export const searchFiles = async (userId, searchOptions = {}) => {
  try {
    const {
      query: searchQuery = '',
      mimeType = null,
      fileType = null, // 'file' or 'folder'
      includeTrash = false,
      sortBy = 'name',
      sortOrder = 'asc',
      limit = 100,
      offset = 0
    } = searchOptions

    // Build WHERE conditions
    const conditions = ['user_id = $1']
    const values = [userId]
    let paramIndex = 2

    // Trash filter
    if (includeTrash) {
      conditions.push('deleted_at IS NOT NULL')
    } else {
      conditions.push('deleted_at IS NULL')
    }

    // Search query (file name)
    if (searchQuery && searchQuery.trim() !== '') {
      conditions.push(`name ILIKE $${paramIndex}`)
      values.push(`%${searchQuery.trim()}%`)
      paramIndex++
    }

    // MIME type filter
    if (mimeType && mimeType.trim() !== '') {
      if (mimeType.endsWith('/')) {
        // Prefix match (e.g., 'image/' matches all image types)
        conditions.push(`mime_type LIKE $${paramIndex}`)
        values.push(`${mimeType}%`)
      } else {
        // Exact match
        conditions.push(`mime_type = $${paramIndex}`)
        values.push(mimeType)
      }
      paramIndex++
    }

    // File type filter
    if (fileType === 'file') {
      conditions.push('is_folder = false')
    } else if (fileType === 'folder') {
      conditions.push('is_folder = true')
    }

    // Validate sortBy
    const validSortFields = ['name', 'size', 'created_at', 'updated_at']
    const validSortOrder = ['asc', 'desc']
    const sortField = validSortFields.includes(sortBy) ? sortBy : 'name'
    const sortDirection = validSortOrder.includes(sortOrder.toLowerCase()) ? sortOrder.toUpperCase() : 'ASC'

    // Build query
    const whereClause = conditions.join(' AND ')
    const sql = `
      SELECT id, name, path, full_path, size, mime_type, is_folder, parent_id, 
             file_url, deleted_at, created_at, updated_at
      FROM files 
      WHERE ${whereClause}
      ORDER BY ${sortField} ${sortDirection}
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `
    values.push(limit, offset)

    // Get total count for pagination
    const countSql = `
      SELECT COUNT(*) as total
      FROM files 
      WHERE ${whereClause}
    `
    const countValues = values.slice(0, -2) // Remove limit and offset

    const [result, countResult] = await Promise.all([
      query(sql, values),
      query(countSql, countValues)
    ])

    return {
      files: result.rows,
      total: parseInt(countResult.rows[0].total, 10),
      limit,
      offset
    }
  } catch (error) {
    console.error('Error searching files:', error)
    throw error
  }
}

