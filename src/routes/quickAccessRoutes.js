import express from 'express'
import { authenticate } from '../middleware/authMiddleware.js'
import {
  getSharedFiles,
  getRecentFilesController,
  getStarredFilesController,
  starFileController,
  unstarFileController,
  checkStarredStatus,
  logActivityController
} from '../controllers/quickAccessController.js'

const router = express.Router()

// All routes require authentication
router.use(authenticate)

// Get shared files
router.get('/shared', getSharedFiles)

// Get recent files
router.get('/recent', getRecentFilesController)

// Get starred files
router.get('/starred', getStarredFilesController)

// Star/unstar file
router.post('/star/:fileId', starFileController)
router.delete('/star/:fileId', unstarFileController)
router.get('/star/:fileId/check', checkStarredStatus)

// Log activity
router.post('/activity', logActivityController)

export default router

