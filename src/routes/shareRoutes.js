import express from 'express'
import { authenticate } from '../middleware/authMiddleware.js'
import {
  createShare,
  getSharesForFile,
  getUserSharesController,
  revokeShareController,
  updateShareController,
  getPublicShare,
  verifySharePasswordController,
  downloadSharedFile,
  previewSharedFile
} from '../controllers/shareController.js'

const router = express.Router()

// Public routes (no authentication required)
router.get('/public/:token', getPublicShare)
router.post('/public/:token/verify', verifySharePasswordController)
router.get('/public/:token/download', downloadSharedFile)
router.get('/public/:token/preview', previewSharedFile)

// Protected routes (require authentication)
router.use(authenticate)

router.post('/', createShare)
router.get('/', getUserSharesController)
router.get('/file/:fileId', getSharesForFile)
router.delete('/:shareId', revokeShareController)
router.put('/:shareId', updateShareController)

export default router

