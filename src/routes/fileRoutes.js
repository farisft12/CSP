import express from 'express'
import { authenticate } from '../middleware/authMiddleware.js'
import { uploadSingle } from '../middleware/uploadMiddleware.js'
import {
  listFiles,
  getTree,
  uploadFile,
  createFolderController,
  renameFileController,
  deleteFile,
  restoreFile,
  permanentDeleteFile,
  emptyTrashController,
  moveFileController,
  downloadFile,
  previewFile,
  getFileDetails,
  searchFilesController
} from '../controllers/fileController.js'

const router = express.Router()

// All routes require authentication
router.use(authenticate)

// Get files and folders
// GET /api/files?path=/documents&trash=false
router.get('/', listFiles)

// Get folder tree structure
// GET /api/files/tree
router.get('/tree', getTree)

// Search files
// GET /api/files/search?query=test&mimeType=image/&sortBy=name&sortOrder=asc
router.get('/search', searchFilesController)

// Preview file (must be before /:id route)
// GET /api/files/:id/preview
router.get('/:id/preview', previewFile)

// Download file
// GET /api/files/:id/download
router.get('/:id/download', downloadFile)

// Get file details
// GET /api/files/:id
router.get('/:id', getFileDetails)

// Upload file
// POST /api/files/upload
router.post('/upload', uploadSingle, uploadFile)

// Create folder
// POST /api/files/folder
router.post('/folder', createFolderController)

// Rename file or folder
// PUT /api/files/:id/rename
router.put('/:id/rename', renameFileController)

// Move file to another folder
// POST /api/files/:id/move
router.post('/:id/move', moveFileController)

// Restore file from trash
// POST /api/files/:id/restore
router.post('/:id/restore', restoreFile)

// Move file to trash (soft delete)
// DELETE /api/files/:id
router.delete('/:id', deleteFile)

// Permanently delete file
// DELETE /api/files/:id/permanent
router.delete('/:id/permanent', permanentDeleteFile)

// Empty trash
// DELETE /api/files/trash/empty
router.delete('/trash/empty', emptyTrashController)

export default router

