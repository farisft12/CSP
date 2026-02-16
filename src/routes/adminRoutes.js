// Admin Routes
import express from 'express'
import { 
  getPendingUsers, 
  getAllUsers, 
  verifyUser, 
  rejectUser 
} from '../controllers/adminController.js'
import { authenticate } from '../middleware/authMiddleware.js'
import { isAdmin } from '../middleware/adminMiddleware.js'

const router = express.Router()

// Semua route admin memerlukan authentication dan admin role
router.use(authenticate)
router.use(isAdmin)

/**
 * @route   GET /api/admin/users/pending
 * @desc    Get all pending (unverified) users
 * @access  Private (Admin only)
 */
router.get('/users/pending', getPendingUsers)

/**
 * @route   GET /api/admin/users
 * @desc    Get all users
 * @access  Private (Admin only)
 */
router.get('/users', getAllUsers)

/**
 * @route   PUT /api/admin/users/:id/verify
 * @desc    Verify user by admin
 * @access  Private (Admin only)
 */
router.put('/users/:id/verify', verifyUser)

/**
 * @route   PUT /api/admin/users/:id/reject
 * @desc    Reject/Unverify user (optional)
 * @access  Private (Admin only)
 */
router.put('/users/:id/reject', rejectUser)

export default router

