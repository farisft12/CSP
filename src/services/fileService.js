/**
 * File Service - Frontend API calls untuk file management
 */

const getApiUrl = () => {
  const apiUrl = import.meta.env.VITE_API_URL
  if (!apiUrl) {
    console.error('❌ Error: VITE_API_URL tidak ditemukan di environment variables')
    return null
  }
  return apiUrl
}

const getAuthHeaders = () => {
  const token = localStorage.getItem('token')
  return {
    'Content-Type': 'application/json',
    'Authorization': token ? `Bearer ${token}` : ''
  }
}

/**
 * Get files and folders
 */
export const getFiles = async (path = '/', includeTrash = false) => {
  const API_URL = getApiUrl()
  if (!API_URL) return { success: false, message: 'API URL tidak ditemukan' }

  try {
    const response = await fetch(
      `${API_URL}/files?path=${encodeURIComponent(path)}&trash=${includeTrash}`,
      {
        method: 'GET',
        headers: getAuthHeaders()
      }
    )

    const data = await response.json()

    if (!response.ok) {
      return { success: false, message: data.message || 'Gagal mengambil daftar file' }
    }

    return { success: true, data: data.data, count: data.count }
  } catch (error) {
    console.error('Error fetching files:', error)
    return { success: false, message: 'Gagal mengambil daftar file' }
  }
}

/**
 * Search files
 */
export const searchFiles = async (searchOptions = {}) => {
  const API_URL = getApiUrl()
  if (!API_URL) return { success: false, message: 'API URL tidak ditemukan' }

  try {
    const queryParams = new URLSearchParams()
    
    if (searchOptions.query) queryParams.append('query', searchOptions.query)
    if (searchOptions.mimeType) queryParams.append('mimeType', searchOptions.mimeType)
    if (searchOptions.fileType) queryParams.append('fileType', searchOptions.fileType)
    if (searchOptions.includeTrash) queryParams.append('includeTrash', searchOptions.includeTrash.toString())
    if (searchOptions.sortBy) queryParams.append('sortBy', searchOptions.sortBy)
    if (searchOptions.sortOrder) queryParams.append('sortOrder', searchOptions.sortOrder)
    if (searchOptions.limit) queryParams.append('limit', searchOptions.limit.toString())
    if (searchOptions.offset) queryParams.append('offset', searchOptions.offset.toString())

    const response = await fetch(
      `${API_URL}/files/search?${queryParams.toString()}`,
      {
        method: 'GET',
        headers: getAuthHeaders()
      }
    )

    const data = await response.json()

    if (!response.ok) {
      return { success: false, message: data.message || 'Gagal mencari file' }
    }

    return { success: true, data: data.data, pagination: data.pagination }
  } catch (error) {
    console.error('Error searching files:', error)
    return { success: false, message: 'Gagal mencari file' }
  }
}

/**
 * Get folder tree
 */
export const getFolderTree = async () => {
  const API_URL = getApiUrl()
  if (!API_URL) return { success: false, message: 'API URL tidak ditemukan' }

  try {
    const response = await fetch(`${API_URL}/files/tree`, {
      method: 'GET',
      headers: getAuthHeaders()
    })

    const data = await response.json()

    if (!response.ok) {
      return { success: false, message: data.message || 'Gagal mengambil struktur folder' }
    }

    return { success: true, data: data.data }
  } catch (error) {
    console.error('Error fetching folder tree:', error)
    return { success: false, message: 'Gagal mengambil struktur folder' }
  }
}

/**
 * Upload file
 */
export const uploadFile = async (file, path = '/') => {
  const API_URL = getApiUrl()
  if (!API_URL) return { success: false, message: 'API URL tidak ditemukan' }

  try {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('path', path)

    const token = localStorage.getItem('token')
    const response = await fetch(`${API_URL}/files/upload`, {
      method: 'POST',
      headers: {
        'Authorization': token ? `Bearer ${token}` : ''
        // Don't set Content-Type, browser will set it with boundary
      },
      body: formData
    })

    const data = await response.json()

    if (!response.ok) {
      return { success: false, message: data.message || 'Gagal mengupload file' }
    }

    return { success: true, data: data.data, message: data.message }
  } catch (error) {
    console.error('Error uploading file:', error)
    return { success: false, message: 'Gagal mengupload file' }
  }
}

/**
 * Create folder
 */
export const createFolder = async (name, path = '/') => {
  const API_URL = getApiUrl()
  if (!API_URL) return { success: false, message: 'API URL tidak ditemukan' }

  try {
    const response = await fetch(`${API_URL}/files/folder`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ name, path })
    })

    const data = await response.json()

    if (!response.ok) {
      return { success: false, message: data.message || 'Gagal membuat folder' }
    }

    return { success: true, data: data.data, message: data.message }
  } catch (error) {
    console.error('Error creating folder:', error)
    return { success: false, message: 'Gagal membuat folder' }
  }
}

/**
 * Rename file or folder
 */
export const renameFile = async (fileId, newName) => {
  const API_URL = getApiUrl()
  if (!API_URL) return { success: false, message: 'API URL tidak ditemukan' }

  try {
    const response = await fetch(`${API_URL}/files/${fileId}/rename`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({ name: newName })
    })

    const data = await response.json()

    if (!response.ok) {
      return { success: false, message: data.message || 'Gagal mengubah nama file' }
    }

    return { success: true, data: data.data, message: data.message }
  } catch (error) {
    console.error('Error renaming file:', error)
    return { success: false, message: 'Gagal mengubah nama file' }
  }
}

/**
 * Delete file (move to trash)
 */
export const deleteFile = async (fileId) => {
  const API_URL = getApiUrl()
  if (!API_URL) return { success: false, message: 'API URL tidak ditemukan' }

  try {
    const response = await fetch(`${API_URL}/files/${fileId}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    })

    const data = await response.json()

    if (!response.ok) {
      return { success: false, message: data.message || 'Gagal menghapus file' }
    }

    return { success: true, message: data.message }
  } catch (error) {
    console.error('Error deleting file:', error)
    return { success: false, message: 'Gagal menghapus file' }
  }
}

/**
 * Restore file from trash
 */
export const restoreFile = async (fileId) => {
  const API_URL = getApiUrl()
  if (!API_URL) return { success: false, message: 'API URL tidak ditemukan' }

  try {
    const response = await fetch(`${API_URL}/files/${fileId}/restore`, {
      method: 'POST',
      headers: getAuthHeaders()
    })

    const data = await response.json()

    if (!response.ok) {
      return { success: false, message: data.message || 'Gagal memulihkan file' }
    }

    return { success: true, data: data.data, message: data.message }
  } catch (error) {
    console.error('Error restoring file:', error)
    return { success: false, message: 'Gagal memulihkan file' }
  }
}

/**
 * Permanently delete file
 */
export const permanentDeleteFile = async (fileId) => {
  const API_URL = getApiUrl()
  if (!API_URL) return { success: false, message: 'API URL tidak ditemukan' }

  try {
    const response = await fetch(`${API_URL}/files/${fileId}/permanent`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    })

    const data = await response.json()

    if (!response.ok) {
      return { success: false, message: data.message || 'Gagal menghapus file permanen' }
    }

    return { success: true, message: data.message }
  } catch (error) {
    console.error('Error permanently deleting file:', error)
    return { success: false, message: 'Gagal menghapus file permanen' }
  }
}

/**
 * Empty trash
 */
export const emptyTrash = async () => {
  const API_URL = getApiUrl()
  if (!API_URL) return { success: false, message: 'API URL tidak ditemukan' }

  try {
    const response = await fetch(`${API_URL}/files/trash/empty`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    })

    const data = await response.json()

    if (!response.ok) {
      return { success: false, message: data.message || 'Gagal mengosongkan trash' }
    }

    return { success: true, message: data.message, deletedCount: data.deletedCount }
  } catch (error) {
    console.error('Error emptying trash:', error)
    return { success: false, message: 'Gagal mengosongkan trash' }
  }
}

/**
 * Move file to another folder
 */
export const moveFile = async (fileId, newPath) => {
  const API_URL = getApiUrl()
  if (!API_URL) return { success: false, message: 'API URL tidak ditemukan' }

  try {
    const response = await fetch(`${API_URL}/files/${fileId}/move`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ path: newPath })
    })

    const data = await response.json()

    if (!response.ok) {
      return { success: false, message: data.message || 'Gagal memindahkan file' }
    }

    return { success: true, data: data.data, message: data.message }
  } catch (error) {
    console.error('Error moving file:', error)
    return { success: false, message: 'Gagal memindahkan file' }
  }
}

/**
 * Log activity (internal helper)
 */
const logActivityInternal = async (fileId, activityType) => {
  const API_URL = getApiUrl()
  if (!API_URL) return

  try {
    const token = localStorage.getItem('token')
    await fetch(`${API_URL}/quick-access/activity`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': token ? `Bearer ${token}` : ''
      },
      body: JSON.stringify({ fileId, activityType })
    })
  } catch (error) {
    console.error('Error logging activity:', error)
  }
}

/**
 * Download file
 */
export const downloadFile = async (fileId, fileName) => {
  const API_URL = getApiUrl()
  if (!API_URL) return { success: false, message: 'API URL tidak ditemukan' }

  try {
    const token = localStorage.getItem('token')
    const response = await fetch(`${API_URL}/files/${fileId}/download`, {
      method: 'GET',
      headers: {
        'Authorization': token ? `Bearer ${token}` : ''
      }
    })

    if (!response.ok) {
      const data = await response.json()
      return { success: false, message: data.message || 'Gagal mendownload file' }
    }

    // Get blob and create download link
    const blob = await response.blob()
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = fileName || 'download'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)

    // Log activity for Recent files tracking
    logActivityInternal(fileId, 'download').catch(err => console.error('Error logging download activity:', err))

    return { success: true, message: 'File berhasil didownload' }
  } catch (error) {
    console.error('Error downloading file:', error)
    return { success: false, message: 'Gagal mendownload file' }
  }
}
