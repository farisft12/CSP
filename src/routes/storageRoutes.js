import express from 'express'
import { authenticate } from '../middleware/authMiddleware.js'
import { getStorageInfo, recalculateStorage, updateUserStorageQuota } from '../controllers/storageController.js'

const router = express.Router()

// All routes require authentication
router.use(authenticate)

// Get storage info
router.get('/', getStorageInfo)

// Recalculate storage
router.post('/recalculate', recalculateStorage)

// Update storage quota (admin only)
router.put('/quota/:userId', updateUserStorageQuota)

export default router

