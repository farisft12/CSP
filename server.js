// Backend API Server dengan Express.js
// Menggunakan struktur MVC (Model-View-Controller)
// Usage: node server.js

import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import { testConnection } from './src/config/database.js'
import authRoutes from './src/routes/authRoutes.js'
import adminRoutes from './src/routes/adminRoutes.js'
import fileRoutes from './src/routes/fileRoutes.js'
import shareRoutes from './src/routes/shareRoutes.js'
import storageRoutes from './src/routes/storageRoutes.js'
import quickAccessRoutes from './src/routes/quickAccessRoutes.js'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Load environment variables
dotenv.config()

const app = express()
const PORT = process.env.PORT || 3001

// Middleware
app.use(cors())
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// Serve uploaded files statically
app.use('/uploads', express.static(path.join(__dirname, 'uploads')))

// Request logging middleware (optional)
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`)
  next()
})

// Health check endpoint
app.get('/api/health', async (req, res) => {
  const dbStatus = await testConnection()
  res.json({
    status: 'ok',
    database: dbStatus.success ? 'connected' : 'disconnected',
    message: dbStatus.message,
    timestamp: new Date().toISOString()
  })
})

// API Routes
app.use('/api/auth', authRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/files', fileRoutes)
app.use('/api/shares', shareRoutes)
app.use('/api/storage', storageRoutes)
app.use('/api/quick-access', quickAccessRoutes)

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint tidak ditemukan'
  })
})

// Error handler
app.use((err, req, res, next) => {
  console.error('Error:', err)
  
  // Multer error handling
  if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'File terlalu besar. Maksimal 100MB.'
      })
    }
    return res.status(400).json({
      success: false,
      message: 'Error saat upload file: ' + err.message
    })
  }
  
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Terjadi kesalahan server',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  })
})

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`)
  console.log(`📊 API endpoints:`)
  console.log(`   GET  /api/health - Health check`)
  console.log(`   POST /api/auth/login - Login user (JWT)`)
  console.log(`   POST /api/auth/register - Register user (JWT)`)
  console.log(`   GET  /api/auth/me - Get current user profile (Protected)`)
  console.log(`   GET  /api/admin/users/pending - Get pending users (Admin only)`)
  console.log(`   GET  /api/admin/users - Get all users (Admin only)`)
  console.log(`   PUT  /api/admin/users/:id/verify - Verify user (Admin only)`)
  console.log(`   PUT  /api/admin/users/:id/reject - Reject user (Admin only)`)
  console.log(`   GET  /api/files - List files and folders (Protected)`)
  console.log(`   POST /api/files/upload - Upload file (Protected)`)
  console.log(`   POST /api/files/folder - Create folder (Protected)`)
  console.log(`   GET  /api/files/:id/download - Download file (Protected)`)
  console.log(`   DELETE /api/files/:id - Move to trash (Protected)`)
  console.log(`   DELETE /api/files/:id/permanent - Permanent delete (Protected)`)
  console.log(`   POST /api/files/:id/restore - Restore from trash (Protected)`)
  console.log(`   DELETE /api/files/trash/empty - Empty trash (Protected)`)
  console.log(`   POST /api/shares - Create share link (Protected)`)
  console.log(`   GET  /api/shares/public/:token - Get public share info (Public)`)
  console.log(`   GET  /api/shares/public/:token/download - Download shared file (Public)`)
  console.log(`   GET  /api/shares/public/:token/preview - Preview shared file (Public)`)
  console.log(`   DELETE /api/shares/:shareId - Revoke share link (Protected)`)
  console.log(`   GET  /api/storage - Get storage info (Protected)`)
  console.log(`   POST /api/storage/recalculate - Recalculate storage (Protected)`)
  console.log(`   GET  /api/files/search - Search files (Protected)`)
  console.log(`   GET  /api/quick-access/shared - Get shared files (Protected)`)
  console.log(`   GET  /api/quick-access/recent - Get recent files (Protected)`)
  console.log(`   GET  /api/quick-access/starred - Get starred files (Protected)`)
  console.log(`   POST /api/quick-access/star/:fileId - Star file (Protected)`)
  console.log(`   DELETE /api/quick-access/star/:fileId - Unstar file (Protected)`)
  console.log(`\n💡 Environment: ${process.env.NODE_ENV || 'development'}`)
})

