import multer from 'multer'
import path from 'path'
import fs from 'fs-extra'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, '../../uploads')
fs.ensureDirSync(uploadsDir)

// Configure storage
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const userId = req.user?.id
    if (!userId) {
      return cb(new Error('User not authenticated'), null)
    }

    // Create user-specific upload directory
    const userUploadDir = path.join(uploadsDir, `user-${userId}`)
    await fs.ensureDir(userUploadDir)
    cb(null, userUploadDir)
  },
  filename: (req, file, cb) => {
    // Generate unique filename: timestamp-random-originalname
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
    const ext = path.extname(file.originalname)
    const nameWithoutExt = path.basename(file.originalname, ext)
    const sanitizedName = nameWithoutExt.replace(/[^a-zA-Z0-9-_]/g, '_')
    cb(null, `${sanitizedName}-${uniqueSuffix}${ext}`)
  }
})

// File filter - allow all file types, but you can restrict here
const fileFilter = (req, file, cb) => {
  // Optional: Add file type restrictions here
  // Example: only allow images and documents
  // const allowedTypes = /jpeg|jpg|png|gif|pdf|doc|docx|xls|xlsx/
  // const mimetype = allowedTypes.test(file.mimetype)
  // const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase())
  
  // if (mimetype && extname) {
  //   return cb(null, true)
  // } else {
  //   cb(new Error('File type not allowed'), false)
  // }
  
  cb(null, true) // Allow all files for now
}

// Configure multer
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB limit
  },
  fileFilter: fileFilter
})

// Middleware for single file upload
export const uploadSingle = upload.single('file')

// Middleware for multiple files upload
export const uploadMultiple = upload.array('files', 10) // Max 10 files

// Get upload directory path
export const getUploadPath = (userId) => {
  return path.join(uploadsDir, `user-${userId}`)
}

// Get full file path
export const getFilePath = (userId, filename) => {
  return path.join(getUploadPath(userId), filename)
}

export default upload

