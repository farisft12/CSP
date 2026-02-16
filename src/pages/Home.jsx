import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { logout, getCurrentUser } from '../services/authService'
import { useNotification } from '../contexts/NotificationContext'
import * as fileService from '../services/fileService'
import * as storageService from '../services/storageService'
import * as quickAccessService from '../services/quickAccessService'
import DragDropUpload from '../components/DragDropUpload'
import PreviewModal from '../components/PreviewModal'
import FolderTree from '../components/FolderTree'
import ShareLinkModal from '../components/ShareLinkModal'
import ContextMenu from '../components/ContextMenu'
import ConfirmDialog from '../components/ConfirmDialog'
import CreateFolderModal from '../components/CreateFolderModal'
import MoveFileModal from '../components/MoveFileModal'

const Home = () => {
  const navigate = useNavigate()
  const { showSuccess, showError } = useNotification()
  const [user, setUser] = useState(null)
  const [files, setFiles] = useState([])
  const [folders, setFolders] = useState([])
  const [trashFiles, setTrashFiles] = useState([]) // Files in trash
  const [currentPath, setCurrentPath] = useState('/')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedFile, setSelectedFile] = useState(null)
  const [showPreview, setShowPreview] = useState(false)
  const [showShareModal, setShowShareModal] = useState(false)
  const [viewMode, setViewMode] = useState('grid') // 'grid' or 'list'
  const [showSidebar, setShowSidebar] = useState(true)
  const [showUploadArea, setShowUploadArea] = useState(false)
  const [isDraggingOverPage, setIsDraggingOverPage] = useState(false)
  const [dragCounter, setDragCounter] = useState(0)
  const [contextMenu, setContextMenu] = useState({ show: false, x: 0, y: 0, file: null })
  const [deleteConfirm, setDeleteConfirm] = useState({ show: false, file: null, permanent: false })
  const [renameModal, setRenameModal] = useState({ show: false, file: null })
  const [emptyTrashConfirm, setEmptyTrashConfirm] = useState(false)
  const [moveModal, setMoveModal] = useState({ show: false, file: null })
  const [searchResults, setSearchResults] = useState([])
  const [isSearching, setIsSearching] = useState(false)
  const [storageInfo, setStorageInfo] = useState(null)
  const [selectedFiles, setSelectedFiles] = useState(new Set()) // Set of file IDs
  const [isSelectionMode, setIsSelectionMode] = useState(false)

  const loadFiles = useCallback(async () => {
    try {
      if (currentPath === '/trash') {
        // Load trash files
        const result = await fileService.getFiles('/', true)
        if (result.success && result.data && Array.isArray(result.data)) {
          // Transform data untuk kompatibilitas dengan frontend
          const transformed = result.data.map(f => ({
            id: f.id,
            name: f.name,
            type: f.is_folder ? 'folder' : 'file',
            size: f.size,
            date: f.created_at,
            path: f.path,
            url: f.file_url,
            deleted: true,
            deletedAt: f.deleted_at,
            originalPath: f.path,
            mime_type: f.mime_type
          }))
          setTrashFiles(transformed)
          setFiles(transformed)
        } else {
          if (showError) {
            showError(result?.message || 'Gagal memuat file trash')
          }
          setFiles([])
          setTrashFiles([])
        }
      } else if (currentPath === '/shared') {
        // Load shared files
        const result = await quickAccessService.getSharedWithMe()
        if (result.success && result.data && Array.isArray(result.data)) {
          const transformed = result.data.map(f => ({
            id: f.id,
            name: f.name,
            type: f.is_folder ? 'folder' : 'file',
            size: f.size,
            date: f.shared_at || f.created_at,
            path: f.path,
            url: f.file_url,
            deleted: false,
            mime_type: f.mime_type,
            is_folder: f.is_folder,
            shared_by: f.shared_by_name,
            shared_permission: f.permission
          }))
          setFiles(transformed)
        } else {
          if (showError) {
            showError(result?.message || 'Gagal memuat shared files')
          }
          setFiles([])
        }
      } else if (currentPath === '/recent') {
        // Load recent files
        const result = await quickAccessService.getRecentFiles(50)
        if (result.success && result.data && Array.isArray(result.data)) {
          const transformed = result.data.map(f => ({
            id: f.id,
            name: f.name,
            type: f.is_folder ? 'folder' : 'file',
            size: f.size,
            date: f.last_accessed || f.created_at,
            path: f.path,
            url: f.file_url,
            deleted: false,
            mime_type: f.mime_type,
            is_folder: f.is_folder,
            last_accessed: f.last_accessed
          }))
          setFiles(transformed)
        } else {
          if (showError) {
            showError(result?.message || 'Gagal memuat recent files')
          }
          setFiles([])
        }
      } else if (currentPath === '/starred') {
        // Load starred files
        const result = await quickAccessService.getStarredFiles()
        if (result.success && result.data && Array.isArray(result.data)) {
          const transformed = result.data.map(f => ({
            id: f.id,
            name: f.name,
            type: f.is_folder ? 'folder' : 'file',
            size: f.size,
            date: f.starred_at || f.created_at,
            path: f.path,
            url: f.file_url,
            deleted: false,
            mime_type: f.mime_type,
            is_folder: f.is_folder,
            starred: true
          }))
          setFiles(transformed)
        } else {
          showError(result.message || 'Gagal memuat starred files')
          setFiles([])
        }
      } else {
        // Load active files from normal path
        const result = await fileService.getFiles(currentPath, false)
        if (result.success && result.data && Array.isArray(result.data)) {
          // Transform data untuk kompatibilitas dengan frontend
          const transformed = result.data.map(f => ({
            id: f.id,
            name: f.name,
            type: f.is_folder ? 'folder' : 'file',
            size: f.size,
            date: f.created_at,
            path: f.path,
            url: f.file_url,
            deleted: false,
            mime_type: f.mime_type,
            is_folder: f.is_folder
          }))
          setFiles(transformed)
        } else {
          showError(result.message || 'Gagal memuat file')
          setFiles([])
        }
      }
    } catch (error) {
      console.error('Error loading files:', error)
      if (showError) {
        showError('Gagal memuat file')
      }
      setFiles([])
    }
  }, [currentPath, showError])

  const loadFolders = useCallback(async () => {
    try {
      const result = await fileService.getFolderTree()
      if (result.success && result.data && Array.isArray(result.data)) {
        // Transform flat structure to tree structure
        const folderMap = {}
        const rootFolders = []
        
        result.data.forEach(folder => {
          folderMap[folder.full_path] = {
            id: folder.id,
            name: folder.name,
            path: folder.full_path,
            children: []
          }
          
          if (!folder.parent_id || folder.path === '/') {
            rootFolders.push(folderMap[folder.full_path])
          } else {
            // Find parent and add to children
            const parentPath = folder.path === '/' ? '/' : folder.path.substring(0, folder.path.lastIndexOf('/'))
            if (folderMap[parentPath]) {
              folderMap[parentPath].children.push(folderMap[folder.full_path])
            } else {
              rootFolders.push(folderMap[folder.full_path])
            }
          }
        })
        
        setFolders(rootFolders)
      } else {
        showError(result.message || 'Gagal memuat struktur folder')
        setFolders([])
      }
    } catch (error) {
      console.error('Error loading folders:', error)
      showError('Gagal memuat struktur folder')
      setFolders([])
    }
  }, [showError])

  const loadStorageInfo = useCallback(async () => {
    try {
      const result = await storageService.getStorageInfo()
      if (result.success && result.data) {
        const { used = 0, quota = 5368709120 } = result.data
        const percentage = quota > 0 ? (used / quota) * 100 : 0
        setStorageInfo({
          ...result.data,
          percentage: Math.min(percentage, 100)
        })
      }
    } catch (error) {
      console.error('Error loading storage info:', error)
    }
  }, [])

  useEffect(() => {
    // Cek apakah user sudah login
    const currentUser = getCurrentUser()
    
    if (!currentUser) {
      navigate('/login')
      return
    }

    // Jika user adalah admin, redirect ke admin panel
    if (currentUser.role === 'admin' || currentUser.role === 'Admin') {
      navigate('/admin')
      return
    }

    setUser(currentUser)
    // Load files and folders asynchronously
    loadFiles().catch(err => console.error('Error loading files:', err))
    loadFolders().catch(err => console.error('Error loading folders:', err))
    loadStorageInfo().catch(err => console.error('Error loading storage info:', err))
  }, [navigate, loadFiles, loadFolders, loadStorageInfo])

  useEffect(() => {
    // Reload files ketika path berubah
    if (user) {
      loadFiles().catch(err => console.error('Error loading files:', err))
      // Clear selection when path changes - clearSelection is defined earlier
      setSelectedFiles(new Set())
      setIsSelectionMode(false)
    }
  }, [currentPath, user, loadFiles])

  const handleFileUpload = useCallback(async (file) => {
    try {
      const result = await fileService.uploadFile(file, currentPath)
      if (result.success && result.data) {
        // Transform data untuk kompatibilitas
        const transformed = {
          id: result.data.id,
          name: result.data.name,
          type: result.data.is_folder ? 'folder' : 'file',
          size: result.data.size,
          date: result.data.created_at,
          path: result.data.path,
          url: result.data.file_url,
          deleted: false,
          mime_type: result.data.mime_type,
          is_folder: result.data.is_folder
        }
        setFiles(prev => [transformed, ...prev])
        showSuccess(result.message || `File ${file.name} berhasil diupload`)
        // Reload storage info after upload
        await loadStorageInfo()
      } else {
        showError(result.message || 'Gagal mengupload file')
      }
    } catch (error) {
      console.error('Error uploading file:', error)
      showError('Gagal mengupload file')
    }
  }, [currentPath, showSuccess, showError, loadStorageInfo])

  // Global drag & drop handlers untuk seluruh halaman
  useEffect(() => {
    const handleDragEnter = (e) => {
      e.preventDefault()
      e.stopPropagation()
      
      // Hanya terima file dari luar browser
      if (e.dataTransfer.types.includes('Files')) {
        setDragCounter(prev => prev + 1)
        setIsDraggingOverPage(true)
      }
    }

    const handleDragLeave = (e) => {
      e.preventDefault()
      e.stopPropagation()
      
      setDragCounter(prev => {
        const newCounter = prev - 1
        if (newCounter === 0) {
          setIsDraggingOverPage(false)
        }
        return newCounter
      })
    }

    const handleDragOver = (e) => {
      e.preventDefault()
      e.stopPropagation()
      
      if (e.dataTransfer.types.includes('Files')) {
        e.dataTransfer.dropEffect = 'copy'
      }
    }

    const handleDrop = async (e) => {
      e.preventDefault()
      e.stopPropagation()
      
      setDragCounter(0)
      setIsDraggingOverPage(false)

      const files = Array.from(e.dataTransfer.files)
      if (files.length === 0) return

      // Upload semua file yang di-drop
      for (const file of files) {
        await handleFileUpload(file)
      }
    }

    // Attach event listeners ke document
    document.addEventListener('dragenter', handleDragEnter)
    document.addEventListener('dragleave', handleDragLeave)
    document.addEventListener('dragover', handleDragOver)
    document.addEventListener('drop', handleDrop)

    return () => {
      document.removeEventListener('dragenter', handleDragEnter)
      document.removeEventListener('dragleave', handleDragLeave)
      document.removeEventListener('dragover', handleDragOver)
      document.removeEventListener('drop', handleDrop)
    }
  }, [handleFileUpload])

  const handleCreateFolder = async (folderName) => {
    try {
      const result = await fileService.createFolder(folderName, currentPath)
      if (result.success && result.data) {
        // Transform data untuk kompatibilitas
        const transformed = {
          id: result.data.id,
          name: result.data.name,
          type: 'folder',
          size: 0,
          date: result.data.created_at,
          path: result.data.path,
          url: null,
          deleted: false,
          is_folder: true
        }
        setFiles(prev => [transformed, ...prev])
        // Reload folders untuk update tree
        await loadFolders()
        showSuccess(result.message || `Folder ${folderName} berhasil dibuat`)
      } else {
        showError(result.message || 'Gagal membuat folder')
      }
    } catch (error) {
      console.error('Error creating folder:', error)
      showError('Gagal membuat folder')
    }
  }

  // Multiple File Selection Functions (defined early for use in other functions)
  const toggleFileSelection = (fileId) => {
    setSelectedFiles(prev => {
      const newSet = new Set(prev)
      if (newSet.has(fileId)) {
        newSet.delete(fileId)
      } else {
        newSet.add(fileId)
      }
      if (newSet.size === 0) {
        setIsSelectionMode(false)
      }
      return newSet
    })
  }

  const clearSelection = () => {
    setSelectedFiles(new Set())
    setIsSelectionMode(false)
  }

  const handleFolderSelect = (folder) => {
    const newPath = folder.full_path || folder.path || '/'
    setCurrentPath(newPath)
    clearSelection() // Clear selection when navigating
    // Load files akan dipanggil oleh useEffect yang memantau currentPath
  }

  const handleFileClick = (file) => {
    if (isSelectionMode) {
      toggleFileSelection(file.id)
      return
    }
    
    // Don't allow folder navigation in Quick Access paths
    if (['/shared', '/recent', '/starred', '/trash'].includes(currentPath)) {
      if (file.is_folder || file.type === 'folder') {
        showError('Tidak dapat membuka folder di Quick Access. Silakan buka dari My Files.')
        return
      }
    }
    
    if (file.is_folder || file.type === 'folder') {
      const newPath = file.full_path || file.path || '/'
      setCurrentPath(newPath)
      clearSelection() // Clear selection when navigating
    } else {
      setSelectedFile(file)
      setShowPreview(true)
      // Log activity for Recent files tracking (fire and forget)
      if (quickAccessService?.logActivity) {
        quickAccessService.logActivity(file.id, 'view').catch(err => {
          console.error('Error logging activity:', err)
          // Don't show error to user, this is just for tracking
        })
      }
    }
  }

  const handleShare = (file) => {
    setSelectedFile(file)
    setShowShareModal(true)
  }

  const handleStar = async (file) => {
    try {
      if (file.starred) {
        const result = await quickAccessService.unstarFile(file.id)
        if (result.success) {
          showSuccess('File berhasil dihapus dari Starred')
          setFiles(prev => prev.map(f => f.id === file.id ? { ...f, starred: false } : f))
        } else {
          showError(result.message || 'Gagal unstar file')
        }
      } else {
        const result = await quickAccessService.starFile(file.id)
        if (result.success) {
          showSuccess('File berhasil ditambahkan ke Starred')
          setFiles(prev => prev.map(f => f.id === file.id ? { ...f, starred: true } : f))
        } else {
          showError(result.message || 'Gagal star file')
        }
      }
      // Reload files if in starred view
      if (currentPath === '/starred') {
        await loadFiles()
      }
    } catch (error) {
      console.error('Error toggling star:', error)
      showError('Gagal mengubah status star')
    }
  }

  const handleDeleteClick = (file, isPermanent = false) => {
    setDeleteConfirm({ 
      show: true, 
      file: file, 
      permanent: isPermanent,
      isPermanent: isPermanent
    })
  }

  const handleDeleteConfirm = async () => {
    if (!deleteConfirm.file) return

    const file = deleteConfirm.file
    const isBulk = file.isBulk === true
    const fileIds = isBulk ? file.id : [file.id]
    const fileName = file.name
    const isPermanent = deleteConfirm.isPermanent !== undefined ? deleteConfirm.isPermanent : deleteConfirm.permanent

    try {
      let successCount = 0
      let failCount = 0

      if (isPermanent) {
        // Permanent delete dari trash
        for (const fileId of fileIds) {
          try {
            const result = await fileService.permanentDeleteFile(fileId)
            if (result.success) {
              successCount++
              setTrashFiles(prev => prev.filter(f => f.id !== fileId))
              setFiles(prev => prev.filter(f => f.id !== fileId))
            } else {
              failCount++
            }
          } catch (error) {
            failCount++
          }
        }

        if (successCount > 0) {
          showSuccess(isBulk ? `${successCount} file berhasil dihapus permanen` : `${fileName} berhasil dihapus permanen`)
        }
        if (failCount > 0) {
          showError(`${failCount} file gagal dihapus`)
        }
      } else {
        // Move to trash
        for (const fileId of fileIds) {
          try {
            const result = await fileService.deleteFile(fileId)
            if (result.success) {
              successCount++
              setFiles(prev => prev.filter(f => f.id !== fileId))
            } else {
              failCount++
            }
          } catch (error) {
            failCount++
          }
        }

        // Reload trash jika di halaman trash
        if (currentPath === '/trash') {
          await loadFiles()
        }

        if (successCount > 0) {
          showSuccess(isBulk ? `${successCount} file dipindahkan ke Trash` : `${fileName} dipindahkan ke Trash`)
          // Reload storage info after delete (file moved to trash, storage decreased)
          await loadStorageInfo()
          // Clear selection if bulk operation
          if (isBulk) {
            clearSelection()
          }
        }
        if (failCount > 0) {
          showError(`${failCount} file gagal dihapus`)
        }
      }
    } catch (error) {
      console.error('Error deleting file:', error)
      showError('Gagal menghapus file')
    }
    
    setDeleteConfirm({ show: false, file: null, permanent: false, isPermanent: false })
  }

  const handleRestore = async (file) => {
    try {
      const result = await fileService.restoreFile(file.id)
      if (result.success) {
        // Remove from trash
        setTrashFiles(prev => prev.filter(f => f.id !== file.id))
        setFiles(prev => prev.filter(f => f.id !== file.id))
        
        // Reload files if in the restored file's path
        if (result.data && (currentPath === result.data.path || currentPath === '/trash')) {
          await loadFiles()
        }
        
        showSuccess(result.message || `${file.name} berhasil dipulihkan`)
        // Reload storage info after restore (file restored, storage increased)
        await loadStorageInfo()
      } else {
        showError(result.message || 'Gagal memulihkan file')
      }
    } catch (error) {
      console.error('Error restoring file:', error)
      showError('Gagal memulihkan file')
    }
  }

  const handleEmptyTrash = () => {
    setEmptyTrashConfirm(true)
  }

  const handleEmptyTrashConfirm = async () => {
    try {
      const result = await fileService.emptyTrash()
      if (result.success) {
        setTrashFiles([])
        setFiles([])
        showSuccess(result.message || 'Trash berhasil dikosongkan')
        setEmptyTrashConfirm(false)
      } else {
        showError(result.message || 'Gagal mengosongkan trash')
      }
    } catch (error) {
      console.error('Error emptying trash:', error)
      showError('Gagal mengosongkan trash')
    }
  }

  const handleEmptyTrashCancel = () => {
    setEmptyTrashConfirm(false)
  }

  const handleDeleteCancel = () => {
    setDeleteConfirm({ show: false, file: null })
  }

  const handleRightClick = (e, file) => {
    e.preventDefault()
    e.stopPropagation()
    setContextMenu({
      show: true,
      x: e.clientX,
      y: e.clientY,
      file: file
    })
  }

  const handleDownload = (file) => {
    if (file.url) {
      const link = document.createElement('a')
      link.href = file.url
      link.download = file.name
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      showSuccess(`Downloading ${file.name}...`)
    } else {
      showError('URL file tidak tersedia')
    }
  }

  const handleRename = (file) => {
    setRenameModal({ show: true, file: file })
  }

  const handleRenameConfirm = (newName) => {
    if (!renameModal.file) return
    
    const file = renameModal.file
    if (newName && newName.trim() && newName !== file.name) {
      setFiles(prev => prev.map(f => 
        f.id === file.id ? { ...f, name: newName.trim() } : f
      ))
      showSuccess(`File berhasil diubah nama menjadi ${newName.trim()}`)
    }
    setRenameModal({ show: false, file: null })
  }

  const handleRenameCancel = () => {
    setRenameModal({ show: false, file: null })
  }

  const handleMove = (file) => {
    setMoveModal({ show: true, file: file })
  }

  const handleMoveConfirm = async (file, newPath) => {
    try {
      if (!newPath) {
        showError('Path tujuan tidak boleh kosong')
        return
      }

      const isBulk = file.isBulk === true
      const fileIds = isBulk ? file.selectedIds : [file.id]
      
      let successCount = 0
      let failCount = 0

      for (const fileId of fileIds) {
        try {
          const result = await fileService.moveFile(fileId, newPath)
          if (result.success) {
            successCount++
            setFiles(prev => prev.filter(f => f.id !== fileId))
          } else {
            failCount++
          }
        } catch (error) {
          failCount++
        }
      }

      if (successCount > 0) {
        showSuccess(isBulk ? `${successCount} file berhasil dipindahkan` : 'File berhasil dipindahkan')
        // Reload folders if it's a folder
        if (file.is_folder || file.type === 'folder') {
          await loadFolders()
        }
        // Reload files to show updated structure
        await loadFiles()
        // Clear selection if bulk operation
        if (isBulk) {
          clearSelection()
        }
      }
      if (failCount > 0) {
        showError(`${failCount} file gagal dipindahkan`)
      }
    } catch (error) {
      console.error('Error moving file:', error)
      throw error
    }
  }

  // Close context menu when clicking outside
  useEffect(() => {
    const handleClick = () => {
      if (contextMenu.show) {
        setContextMenu({ show: false, x: 0, y: 0, file: null })
      }
    }

    document.addEventListener('click', handleClick)
    return () => document.removeEventListener('click', handleClick)
  }, [contextMenu.show])

  // Backend search functionality
  useEffect(() => {
    const performSearch = async () => {
      if (!searchQuery || searchQuery.trim() === '') {
        setSearchResults([])
        return
      }

      setIsSearching(true)
      try {
        const result = await fileService.searchFiles({
          query: searchQuery,
          includeTrash: currentPath === '/trash',
          sortBy: 'name',
          sortOrder: 'asc',
          limit: 100
        })

        if (result.success && result.data && Array.isArray(result.data)) {
          // Transform data untuk kompatibilitas dengan frontend
          const transformed = result.data.map(f => ({
            id: f.id,
            name: f.name,
            type: f.is_folder ? 'folder' : 'file',
            size: f.size,
            date: f.created_at,
            path: f.path,
            url: f.file_url,
            deleted: !!f.deleted_at,
            mime_type: f.mime_type,
            is_folder: f.is_folder
          }))
          setSearchResults(transformed)
        } else {
          setSearchResults([])
        }
      } catch (error) {
        console.error('Error searching files:', error)
        setSearchResults([])
      } finally {
        setIsSearching(false)
      }
    }

    // Debounce search
    const timeoutId = setTimeout(() => {
      performSearch()
    }, 300)

    return () => clearTimeout(timeoutId)
  }, [searchQuery, currentPath, showError])

  const filteredFiles = (searchQuery && searchQuery.trim() !== '') 
    ? (searchResults || [])
    : ((currentPath === '/trash' ? (trashFiles || []) : (files || [])).filter(file => {
        if (!file || !file.name) return false
        if (!searchQuery || searchQuery === '') return true
        return file.name.toLowerCase().includes(searchQuery.toLowerCase())
      }))

  // selectAllFiles and bulk operations (need filteredFiles, so defined after filteredFiles)
  const selectAllFiles = () => {
    const filesList = filteredFiles || []
    if (selectedFiles.size === filesList.length && filesList.length > 0) {
      setSelectedFiles(new Set())
      setIsSelectionMode(false)
    } else {
      setSelectedFiles(new Set(filesList.map(f => f.id).filter(Boolean)))
      setIsSelectionMode(true)
    }
  }

  // Bulk Operations Functions
  const handleBulkDelete = async () => {
    if (selectedFiles.size === 0) return

    const filesList = filteredFiles || []
    const fileNames = filesList
      .filter(f => f && f.id && selectedFiles.has(f.id))
      .slice(0, 3)
      .map(f => f.name)
      .filter(Boolean)
      .join(', ')
    const count = selectedFiles.size

    setDeleteConfirm({
      show: true,
      file: { 
        id: Array.from(selectedFiles), 
        name: count > 3 ? `${fileNames} dan ${count - 3} lainnya` : fileNames, 
        isBulk: true 
      },
      permanent: false
    })
  }

  const handleBulkMove = () => {
    if (selectedFiles.size === 0) return
    
    // Use first file as reference for move modal
    const filesList = filteredFiles || []
    const firstFile = filesList.find(f => f && f.id && selectedFiles.has(f.id))
    if (firstFile) {
      setMoveModal({ 
        show: true, 
        file: { ...firstFile, isBulk: true, selectedIds: Array.from(selectedFiles) } 
      })
    }
  }

  const handleBulkDownload = async () => {
    if (selectedFiles.size === 0) return

    const filesList = filteredFiles || []
    const filesToDownload = filesList.filter(f => f && f.id && selectedFiles.has(f.id) && !f.is_folder && f.type !== 'folder')
    
    if (filesToDownload.length === 0) {
      showError('Tidak ada file yang dapat didownload (folder tidak dapat didownload)')
      return
    }

    try {
      for (const file of filesToDownload) {
        await fileService.downloadFile(file.id, file.name)
        // Small delay to prevent browser blocking multiple downloads
        await new Promise(resolve => setTimeout(resolve, 300))
      }
      showSuccess(`${filesToDownload.length} file berhasil didownload`)
      clearSelection()
    } catch (error) {
      console.error('Error downloading files:', error)
      showError('Gagal mendownload beberapa file')
    }
  }

  const formatFileSize = (bytes) => {
    if (!bytes) return '-'
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB'
    if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(2) + ' MB'
    return (bytes / (1024 * 1024 * 1024)).toFixed(2) + ' GB'
  }

  const formatDate = (dateString) => {
    if (!dateString) return '-'
    const date = new Date(dateString)
    const now = new Date()
    const diffTime = Math.abs(now - date)
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

    if (diffDays === 1) return 'Kemarin'
    if (diffDays < 7) return `${diffDays} hari yang lalu`
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} minggu yang lalu`
    return date.toLocaleDateString('id-ID', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  const getFileIcon = (fileName, isFolder = false) => {
    // Handle folder icon
    if (isFolder) {
      return { 
        icon: 'folder', 
        color: 'text-yellow-600', 
        bg: 'bg-yellow-50', 
        border: 'border-yellow-200',
        isSvg: true
      }
    }

    const ext = fileName.split('.').pop()?.toLowerCase()
    const imageExts = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg']
    const pdfExts = ['pdf']
    const docExts = ['doc', 'docx']
    const excelExts = ['xls', 'xlsx']
    const videoExts = ['mp4', 'avi', 'mov', 'wmv']
    const audioExts = ['mp3', 'wav', 'ogg']

    if (imageExts.includes(ext)) {
      return { icon: '🖼️', color: 'text-green-600', bg: 'bg-green-50', border: 'border-green-200', isSvg: false }
    }
    if (pdfExts.includes(ext)) {
      return { icon: '📄', color: 'text-red-600', bg: 'bg-red-50', border: 'border-red-200', isSvg: false }
    }
    if (docExts.includes(ext)) {
      return { icon: '📝', color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-200', isSvg: false }
    }
    if (excelExts.includes(ext)) {
      return { icon: '📊', color: 'text-green-600', bg: 'bg-green-50', border: 'border-green-200', isSvg: false }
    }
    if (videoExts.includes(ext)) {
      return { icon: '🎥', color: 'text-purple-600', bg: 'bg-purple-50', border: 'border-purple-200', isSvg: false }
    }
    if (audioExts.includes(ext)) {
      return { icon: '🎵', color: 'text-pink-600', bg: 'bg-pink-50', border: 'border-pink-200', isSvg: false }
    }
    return { icon: '📄', color: 'text-gray-600', bg: 'bg-gray-50', border: 'border-gray-200', isSvg: false }
  }

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  // Build breadcrumb path
  const buildBreadcrumb = () => {
    const path = currentPath || '/'
    if (path === '/' || path === '') return [{ name: 'My Files', path: '/' }]
    const parts = path.split('/').filter(Boolean)
    const breadcrumbs = [{ name: 'My Files', path: '/' }]
    let current = ''
    parts.forEach(part => {
      if (part) {
        current += `/${part}`
        breadcrumbs.push({ name: part, path: current })
      }
    })
    return breadcrumbs
  }

  const breadcrumbs = buildBreadcrumb()

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col relative">
      {/* Global Drag Overlay - Muncul saat drag file dari luar */}
      {isDraggingOverPage && (
        <div className="fixed inset-0 z-[9999] bg-blue-500 bg-opacity-20 backdrop-blur-sm flex items-center justify-center pointer-events-none">
          <div className="bg-white rounded-2xl shadow-2xl p-12 border-4 border-blue-500 border-dashed transform scale-105 transition-transform">
            <svg
              className="w-24 h-24 text-blue-500 mx-auto mb-6 animate-bounce"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
              />
            </svg>
            <h3 className="text-2xl font-bold text-gray-900 text-center mb-2">
              Lepaskan file di sini
            </h3>
            <p className="text-gray-600 text-center">
              File akan langsung diupload ke folder saat ini
            </p>
          </div>
        </div>
      )}
      {/* Top Navbar - Google Drive Style */}
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
        <div className="px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14">
            {/* Left: Logo & Menu */}
            <div className="flex items-center flex-1 min-w-0">
              <button
                onClick={() => setShowSidebar(!showSidebar)}
                className="lg:hidden mr-2 p-2 text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
              
              <div className="flex items-center min-w-0 flex-1">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                </div>
                <span className="ml-3 text-lg font-medium text-gray-900 hidden sm:block truncate">CSP Banjarmasin</span>
              </div>
            </div>

            {/* Center: Search Bar */}
            <div className="hidden md:flex flex-1 max-w-2xl mx-8">
              <div className="relative w-full">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <input
                  type="search"
                  placeholder="Cari di My Files"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent focus:bg-white transition-all"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  >
                    <svg className="h-5 w-5 text-gray-400 hover:text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>
            </div>

            {/* Right: Storage & User Menu */}
            <div className="flex items-center space-x-2 flex-shrink-0">
              {/* Storage Info */}
              {storageInfo && (
                <div className="hidden md:flex items-center space-x-2 px-3 py-1.5 bg-gray-50 rounded-lg">
                  <div className="flex flex-col items-end">
                    <span className="text-xs text-gray-600">
                      {storageService.formatBytes(storageInfo.used)} / {storageService.formatBytes(storageInfo.quota)}
                    </span>
                    <div className="w-32 h-1.5 bg-gray-200 rounded-full overflow-hidden mt-1">
                      <div
                        className={`h-full transition-all ${
                          (storageInfo?.percentage || 0) >= 90
                            ? 'bg-red-500'
                            : (storageInfo?.percentage || 0) >= 75
                            ? 'bg-yellow-500'
                            : 'bg-green-500'
                        }`}
                        style={{ width: `${Math.min(storageInfo?.percentage || 0, 100)}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              )}

              <button
                onClick={() => setShowUploadArea(!showUploadArea)}
                className="p-2 text-gray-600 hover:bg-gray-100 rounded-full transition-colors md:hidden"
                title="Upload"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </button>
              
              {user && (
                <div className="hidden sm:flex items-center space-x-3 px-3 py-1.5 rounded-full hover:bg-gray-100 transition-colors cursor-pointer">
                  <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-sm font-medium">
                    {user.name?.charAt(0)?.toUpperCase() || user.email?.charAt(0)?.toUpperCase() || 'U'}
                  </div>
                  <span className="text-sm font-medium text-gray-700 hidden lg:block">{user.name || user.email}</span>
                </div>
              )}
              
              <button
                onClick={handleLogout}
                className="p-2 text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
                title="Keluar"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar - Folder Tree */}
        <aside
          className={`${
            showSidebar ? 'translate-x-0' : '-translate-x-full'
          } lg:translate-x-0 fixed lg:static inset-y-0 left-0 z-40 w-64 bg-white border-r border-gray-200 transition-transform duration-300 ease-in-out overflow-y-auto`}
          style={{ top: '56px' }}
        >
          <div className="p-4">
            <FolderTree
              folders={folders}
              currentPath={currentPath}
              onFolderSelect={handleFolderSelect}
              onCreateFolder={handleCreateFolder}
            />
        </div>
        </aside>

        {/* Overlay untuk mobile */}
        {showSidebar && (
          <div
            className="lg:hidden fixed inset-0 bg-gray-900 bg-opacity-50 z-30"
            style={{ top: '56px' }}
            onClick={() => setShowSidebar(false)}
          ></div>
        )}

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto bg-gray-50" style={{ height: 'calc(100vh - 56px)' }}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            {/* Breadcrumb Navigation */}
            <nav className="mb-6 flex items-center space-x-2 text-sm">
              {breadcrumbs.map((crumb, index) => (
                <React.Fragment key={crumb.path}>
                  {index > 0 && (
                    <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  )}
                  <button
                    onClick={() => {
                      setCurrentPath(crumb.path)
                      handleFolderSelect({ path: crumb.path })
                    }}
                    className={`px-2 py-1 rounded hover:bg-gray-200 transition-colors ${
                      index === breadcrumbs.length - 1
                        ? 'text-gray-900 font-medium'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    {crumb.name}
                  </button>
                </React.Fragment>
              ))}
            </nav>

            {/* Quick Actions Toolbar - Google Drive Style */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3 mb-6">
              <div className="flex items-center justify-between flex-wrap gap-3">
                {/* Selection Mode Toolbar */}
                {isSelectionMode && selectedFiles.size > 0 ? (
                  <>
                    <div className="flex items-center space-x-3 flex-1">
                      <button
                        onClick={clearSelection}
                        className="p-2 text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
                        title="Batal pilih"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                      <span className="text-sm font-medium text-gray-700">
                        {selectedFiles.size} dipilih
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      {currentPath !== '/trash' && (
                        <>
                          <button
                            onClick={handleBulkDownload}
                            className="flex items-center px-3 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium"
                          >
                            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                            </svg>
                            Download
                          </button>
                          <button
                            onClick={handleBulkMove}
                            className="flex items-center px-3 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium"
                          >
                            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                            </svg>
                            Pindahkan
                          </button>
                        </>
                      )}
                      <button
                        onClick={handleBulkDelete}
                        className="flex items-center px-3 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm font-medium"
                      >
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                        Hapus
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="flex items-center space-x-2 flex-1 min-w-0">
                    {currentPath === '/trash' ? (
                    <>
                      <button
                        onClick={handleEmptyTrash}
                        disabled={trashFiles.length === 0}
                        className="flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm font-medium shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                        <span>Kosongkan Trash</span>
                      </button>
                      <span className="text-sm text-gray-500">
                        {trashFiles.length} item di trash
                      </span>
                    </>
                  ) : (
                    <>
                      {/* Select All Checkbox */}
                      {filteredFiles && filteredFiles.length > 0 && (
                        <button
                          onClick={() => {
                            if (!isSelectionMode) {
                              setIsSelectionMode(true)
                            }
                            selectAllFiles()
                          }}
                          className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                          title={filteredFiles && selectedFiles.size === filteredFiles.length ? "Batalkan pilih semua" : "Pilih semua"}
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            {filteredFiles && selectedFiles.size === filteredFiles.length && filteredFiles.length > 0 ? (
                              <>
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" fill="currentColor" />
                              </>
                            ) : (
                              <>
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </>
                            )}
                          </svg>
                        </button>
                      )}

                      {/* New Button */}
                      <button
                        onClick={() => {
                          const input = document.createElement('input')
                          input.type = 'file'
                          input.multiple = true
                          input.onchange = (e) => {
                            Array.from(e.target.files).forEach(file => handleFileUpload(file))
                          }
                          input.click()
                        }}
                        className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium shadow-sm"
                      >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                        <span className="hidden sm:inline">Baru</span>
              </button>

                      {/* Upload Button */}
                      <button
                        onClick={() => {
                          const input = document.createElement('input')
                          input.type = 'file'
                          input.multiple = true
                          input.onchange = (e) => {
                            Array.from(e.target.files).forEach(file => handleFileUpload(file))
                          }
                          input.click()
                        }}
                        className="flex items-center px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium"
                      >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                        </svg>
                        <span className="hidden sm:inline">Upload</span>
                      </button>

                      {/* Folder Button */}
                      <button
                        onClick={() => handleCreateFolder('New Folder')}
                        className="flex items-center px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium"
                      >
                        <svg className="w-5 h-5 mr-2 text-yellow-600" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M10 4H4c-1.11 0-2 .89-2 2v12c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2h-8l-2-2z"/>
                </svg>
                        <span className="hidden sm:inline">Folder</span>
                      </button>
                    </>
                  )}
                  </div>
                )}
                {/* View Toggle & Search (Mobile) */}
                <div className="flex items-center space-x-2">
                  {/* Mobile Search */}
                  <div className="md:hidden relative">
                <input
                  type="search"
                      placeholder="Cari..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-32 px-3 py-1.5 pl-8 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <svg className="w-4 h-4 text-gray-400 absolute left-2.5 top-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                  </div>

                  {/* View Toggle */}
                  <div className="flex items-center bg-gray-100 rounded-lg p-1">
                    <button
                      onClick={() => setViewMode('grid')}
                      className={`p-1.5 rounded transition-colors ${
                        viewMode === 'grid'
                          ? 'bg-white text-blue-600 shadow-sm'
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                      title="Grid View"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                      </svg>
                    </button>
                    <button
                      onClick={() => setViewMode('list')}
                      className={`p-1.5 rounded transition-colors ${
                        viewMode === 'list'
                          ? 'bg-white text-blue-600 shadow-sm'
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                      title="List View"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Drag & Drop Upload Area (Collapsible) */}
            {showUploadArea && (
              <div className="mb-6">
                <DragDropUpload
                  onUpload={handleFileUpload}
                  onFolderCreate={handleCreateFolder}
                />
              </div>
            )}

            {/* Files Display */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              {!filteredFiles || filteredFiles.length === 0 ? (
                <div className="text-center py-16">
                  <svg className="mx-auto h-16 w-16 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <p className="mt-4 text-sm font-medium text-gray-900">
                    {searchQuery ? 'Tidak ada file yang cocok' : 'Tidak ada file di folder ini'}
                  </p>
                  <p className="mt-1 text-sm text-gray-500">
                    {searchQuery ? 'Coba kata kunci lain' : 'Upload atau buat file untuk memulai'}
                  </p>
                </div>
              ) : viewMode === 'grid' ? (
                // Grid View - Google Drive Style
                <div className="p-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                  {filteredFiles && filteredFiles.map((file) => {
                    const fileIcon = getFileIcon(file.name, file.is_folder || file.type === 'folder')
                    return (
                      <div
                        key={file.id}
                        className={`group relative bg-white rounded-lg border transition-all cursor-pointer overflow-hidden ${
                          selectedFiles.has(file.id)
                            ? 'border-blue-500 bg-blue-50 shadow-md'
                            : 'border-gray-200 hover:border-blue-300 hover:shadow-md'
                        }`}
                        onClick={(e) => {
                          if (e.target.type === 'checkbox' || e.target.closest('input[type="checkbox"]')) {
                            return
                          }
                          if (isSelectionMode) {
                            toggleFileSelection(file.id)
                          } else {
                            handleFileClick(file)
                          }
                        }}
                        onContextMenu={(e) => handleRightClick(e, file)}
                      >
                        {/* Selection Checkbox */}
                        <div className="absolute top-2 left-2 z-10">
                          <input
                            type="checkbox"
                            checked={selectedFiles.has(file.id)}
                            onChange={() => {
                              if (!isSelectionMode) setIsSelectionMode(true)
                              toggleFileSelection(file.id)
                            }}
                            onClick={(e) => e.stopPropagation()}
                            className="w-5 h-5 text-blue-600 rounded border-gray-300 focus:ring-blue-500 cursor-pointer"
                          />
                        </div>

                        {/* File Icon */}
                        <div className={`${fileIcon.bg} ${fileIcon.border} border-2 w-full aspect-square rounded-t-lg flex items-center justify-center group-hover:scale-105 transition-transform`}>
                          {fileIcon.isSvg ? (
                            <svg className="w-16 h-16 text-yellow-600" fill="currentColor" viewBox="0 0 24 24">
                              <path d="M10 4H4c-1.11 0-2 .89-2 2v12c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2h-8l-2-2z"/>
                            </svg>
                          ) : (
                            <span className="text-4xl">{fileIcon.icon}</span>
                          )}
                        </div>
                        
                        {/* File Info */}
                        <div className="p-3">
                          <div className="flex items-center justify-between mb-1">
                            <p className="text-xs font-medium text-gray-900 truncate flex-1" title={file.name}>
                              {file.name}
                            </p>
                            {file.starred && (
                              <svg className="w-3 h-3 text-yellow-500 ml-1 flex-shrink-0" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                              </svg>
                            )}
                          </div>
                          <div className="flex items-center justify-between text-xs text-gray-500">
                            <span>{formatFileSize(file.size)}</span>
                            <span>{currentPath === '/trash' && file.deletedAt ? formatDate(file.deletedAt) : formatDate(file.date)}</span>
                          </div>
                          {currentPath === '/trash' && file.originalPath && (
                            <p className="text-xs text-gray-400 mt-1 truncate" title={`Dari: ${file.originalPath}`}>
                              Dari: {file.originalPath === '/' ? 'My Files' : file.originalPath}
                            </p>
                          )}
        </div>

                        {/* Hover Actions */}
                        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <div className="flex space-x-1">
                            {currentPath === '/trash' ? (
                              <>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    handleRestore(file)
                                  }}
                                  className="p-1.5 bg-white rounded-full shadow-md hover:bg-green-50 transition-colors"
                                  title="Pulihkan"
                                >
                                  <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                  </svg>
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    handleDeleteClick(file, true)
                                  }}
                                  className="p-1.5 bg-white rounded-full shadow-md hover:bg-red-50 transition-colors"
                                  title="Hapus Permanen"
                                >
                                  <svg className="w-4 h-4 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                  </svg>
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    handleShare(file)
                                  }}
                                  className="p-1.5 bg-white rounded-full shadow-md hover:bg-gray-50 transition-colors"
                                  title="Bagikan"
                                >
                                  <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                                  </svg>
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    handleDeleteClick(file, false)
                                  }}
                                  className="p-1.5 bg-white rounded-full shadow-md hover:bg-red-50 transition-colors"
                                  title="Hapus"
                                >
                                  <svg className="w-4 h-4 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                  </svg>
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                // List View - Google Drive Style
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nama</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden sm:table-cell">Pemilik</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden md:table-cell">Terakhir diubah</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden lg:table-cell">Ukuran file</th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {filteredFiles && filteredFiles.map((file) => {
                        const fileIcon = getFileIcon(file.name, file.is_folder || file.type === 'folder')
                        return (
                          <tr
                            key={file.id}
                            className={`hover:bg-blue-50 cursor-pointer transition-colors ${
                              selectedFiles.has(file.id) ? 'bg-blue-50' : ''
                            }`}
                            onClick={(e) => {
                              if (e.target.type === 'checkbox' || e.target.closest('input[type="checkbox"]')) {
                                return
                              }
                              if (isSelectionMode) {
                                toggleFileSelection(file.id)
                              } else {
                                handleFileClick(file)
                              }
                            }}
                            onContextMenu={(e) => handleRightClick(e, file)}
                          >
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center">
                                <input
                                  type="checkbox"
                                  checked={selectedFiles.has(file.id)}
                                  onChange={() => {
                                    if (!isSelectionMode) setIsSelectionMode(true)
                                    toggleFileSelection(file.id)
                                  }}
                                  onClick={(e) => e.stopPropagation()}
                                  className="w-5 h-5 text-blue-600 rounded border-gray-300 focus:ring-blue-500 cursor-pointer mr-3"
                                />
                                <div className={`${fileIcon.bg} ${fileIcon.border} border w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0`}>
                                  {fileIcon.isSvg ? (
                                    <svg className="w-6 h-6 text-yellow-600" fill="currentColor" viewBox="0 0 24 24">
                                      <path d="M10 4H4c-1.11 0-2 .89-2 2v12c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2h-8l-2-2z"/>
                    </svg>
                  ) : (
                                    <span className="text-xl">{fileIcon.icon}</span>
                                  )}
                                </div>
                                <div className="ml-4 flex-1">
                                  <div className="flex items-center">
                                    <div className="text-sm font-medium text-gray-900 flex-1">{file.name}</div>
                                    {file.starred && (
                                      <svg className="w-4 h-4 text-yellow-500 ml-2 flex-shrink-0" fill="currentColor" viewBox="0 0 24 24">
                                        <path d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                                      </svg>
                                    )}
                                  </div>
                                  <div className="text-sm text-gray-500 lg:hidden">{formatFileSize(file.size)}</div>
                                  {currentPath === '/trash' && file.originalPath && (
                                    <div className="text-xs text-gray-400 mt-1">
                                      Dari: {file.originalPath === '/' ? 'My Files' : file.originalPath}
                                    </div>
                                  )}
                                  {file.shared_by && (
                                    <div className="text-xs text-gray-500 mt-1">
                                      Dibagikan oleh: {file.shared_by}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 hidden sm:table-cell">
                              {user?.name || 'Saya'}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 hidden md:table-cell">
                              {currentPath === '/trash' && file.deletedAt ? formatDate(file.deletedAt) : formatDate(file.date)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 hidden lg:table-cell">
                              {formatFileSize(file.size)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                              <div className="flex items-center justify-end space-x-2">
                              {currentPath === '/trash' ? (
                                <>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      handleRestore(file)
                                    }}
                                    className="p-2 text-gray-600 hover:text-green-600 hover:bg-green-50 rounded-full transition-colors"
                                    title="Pulihkan"
                                  >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                    </svg>
                                  </button>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      handleDeleteClick(file, true)
                                    }}
                                    className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors"
                                    title="Hapus Permanen"
                                  >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                    </svg>
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      handleShare(file)
                                    }}
                                    className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-full transition-colors"
                                    title="Bagikan"
                                  >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                                    </svg>
                                  </button>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      handleDeleteClick(file, false)
                                    }}
                                    className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors"
                                    title="Hapus"
                                  >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                    </svg>
                                  </button>
                                </>
                              )}
                            </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Storage Info - Google Drive Style */}
            <div className="mt-6 bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                    <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">Storage</p>
                    <p className="text-xs text-gray-500">2.5 GB dari 15 GB digunakan</p>
                  </div>
                </div>
                <button className="text-sm text-blue-600 hover:text-blue-700 font-medium">
                  Upgrade
                </button>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-blue-600 h-2 rounded-full transition-all" style={{ width: '16.67%' }}></div>
          </div>
        </div>
          </div>
        </main>
      </div>

      {/* Preview Modal */}
      <PreviewModal
        file={selectedFile}
        isOpen={showPreview}
        onClose={() => {
          setShowPreview(false)
          setSelectedFile(null)
        }}
      />

      {/* Share Link Modal */}
      <ShareLinkModal
        file={selectedFile}
        isOpen={showShareModal}
        onClose={() => {
          setShowShareModal(false)
          setSelectedFile(null)
        }}
      />

      {/* Context Menu */}
      {contextMenu.show && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          file={contextMenu.file}
          isTrash={currentPath === '/trash'}
          isStarred={contextMenu.file?.starred || false}
          onClose={() => setContextMenu({ show: false, x: 0, y: 0, file: null })}
          onPreview={(file) => {
            setSelectedFile(file)
            setShowPreview(true)
          }}
          onDownload={handleDownload}
          onShare={handleShare}
          onRename={handleRename}
          onDelete={handleDeleteClick}
          onMove={handleMove}
          onRestore={handleRestore}
          onStar={handleStar}
        />
      )}

      {/* Move File Modal */}
      <MoveFileModal
        isOpen={moveModal.show}
        file={moveModal.file}
        onClose={() => setMoveModal({ show: false, file: null })}
        onMove={handleMoveConfirm}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={deleteConfirm.show}
        title={(deleteConfirm.permanent || deleteConfirm.isPermanent) ? "Hapus Permanen?" : "Pindahkan ke Trash?"}
        message={
          deleteConfirm.file
            ? (deleteConfirm.permanent || deleteConfirm.isPermanent)
              ? `File "${deleteConfirm.file.name}" akan dihapus secara permanen. Tindakan ini tidak dapat dibatalkan.`
              : `File "${deleteConfirm.file.name}" akan dipindahkan ke Trash. Anda dapat memulihkannya nanti.`
            : (deleteConfirm.permanent || deleteConfirm.isPermanent)
              ? 'File ini akan dihapus secara permanen. Tindakan ini tidak dapat dibatalkan.'
              : 'File ini akan dipindahkan ke Trash. Anda dapat memulihkannya nanti.'
        }
        confirmText={(deleteConfirm.permanent || deleteConfirm.isPermanent) ? "Hapus Permanen" : "Pindahkan ke Trash"}
        cancelText="Batal"
        type="danger"
        onConfirm={handleDeleteConfirm}
        onCancel={handleDeleteCancel}
      />

      {/* Rename Modal */}
      <CreateFolderModal
        isOpen={renameModal.show}
        onClose={handleRenameCancel}
        onCreate={handleRenameConfirm}
        title="Ubah Nama File"
        initialValue={renameModal.file?.name || ''}
        placeholder="Masukkan nama baru"
      />

      {/* Empty Trash Confirmation Dialog */}
      <ConfirmDialog
        isOpen={emptyTrashConfirm}
        title="Kosongkan Trash?"
        message={`Semua file di Trash (${trashFiles.length} item) akan dihapus permanen dan tidak dapat dipulihkan.`}
        confirmText="Kosongkan Trash"
        cancelText="Batal"
        type="danger"
        onConfirm={handleEmptyTrashConfirm}
        onCancel={handleEmptyTrashCancel}
      />
    </div>
  )
}

export default Home
