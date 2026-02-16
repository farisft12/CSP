// Frontend service for Storage API calls

const getApiUrl = () => {
  const apiUrl = import.meta.env.VITE_API_URL
  if (!apiUrl) {
    console.error('❌ VITE_API_URL tidak ditemukan di environment variables')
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
 * Get storage info
 */
export const getStorageInfo = async () => {
  const API_URL = getApiUrl()
  if (!API_URL) return { success: false, message: 'API URL tidak dikonfigurasi' }

  try {
    const response = await fetch(`${API_URL}/storage`, {
      headers: getAuthHeaders()
    })

    const data = await response.json()

    if (!response.ok) {
      return { success: false, message: data.message || 'Gagal mengambil informasi storage' }
    }

    return { success: true, data: data.data }
  } catch (error) {
    console.error('Error getting storage info:', error)
    return { success: false, message: 'Terjadi kesalahan saat mengambil informasi storage' }
  }
}

/**
 * Recalculate storage
 */
export const recalculateStorage = async () => {
  const API_URL = getApiUrl()
  if (!API_URL) return { success: false, message: 'API URL tidak dikonfigurasi' }

  try {
    const response = await fetch(`${API_URL}/storage/recalculate`, {
      method: 'POST',
      headers: getAuthHeaders()
    })

    const data = await response.json()

    if (!response.ok) {
      return { success: false, message: data.message || 'Gagal recalculate storage' }
    }

    return { success: true, data: data.data, message: data.message }
  } catch (error) {
    console.error('Error recalculating storage:', error)
    return { success: false, message: 'Terjadi kesalahan saat recalculate storage' }
  }
}

/**
 * Format bytes to human readable format
 */
export const formatBytes = (bytes) => {
  if (!bytes || bytes === 0) return '0 B'
  
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

