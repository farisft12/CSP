// Frontend service for Quick Access API calls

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
 * Get files shared with me
 */
export const getSharedWithMe = async () => {
  const API_URL = getApiUrl()
  if (!API_URL) return { success: false, message: 'API URL tidak dikonfigurasi' }

  try {
    const response = await fetch(`${API_URL}/quick-access/shared`, {
      headers: getAuthHeaders()
    })

    const data = await response.json()

    if (!response.ok) {
      return { success: false, message: data.message || 'Gagal mengambil shared files' }
    }

    return { success: true, data: data.data, count: data.count }
  } catch (error) {
    console.error('Error getting shared files:', error)
    return { success: false, message: 'Terjadi kesalahan saat mengambil shared files' }
  }
}

/**
 * Get recent files
 */
export const getRecentFiles = async (limit = 50) => {
  const API_URL = getApiUrl()
  if (!API_URL) return { success: false, message: 'API URL tidak dikonfigurasi' }

  try {
    const response = await fetch(`${API_URL}/quick-access/recent?limit=${limit}`, {
      headers: getAuthHeaders()
    })

    const data = await response.json()

    if (!response.ok) {
      return { success: false, message: data.message || 'Gagal mengambil recent files' }
    }

    return { success: true, data: data.data, count: data.count }
  } catch (error) {
    console.error('Error getting recent files:', error)
    return { success: false, message: 'Terjadi kesalahan saat mengambil recent files' }
  }
}

/**
 * Get starred files
 */
export const getStarredFiles = async () => {
  const API_URL = getApiUrl()
  if (!API_URL) return { success: false, message: 'API URL tidak dikonfigurasi' }

  try {
    const response = await fetch(`${API_URL}/quick-access/starred`, {
      headers: getAuthHeaders()
    })

    const data = await response.json()

    if (!response.ok) {
      return { success: false, message: data.message || 'Gagal mengambil starred files' }
    }

    return { success: true, data: data.data, count: data.count }
  } catch (error) {
    console.error('Error getting starred files:', error)
    return { success: false, message: 'Terjadi kesalahan saat mengambil starred files' }
  }
}

/**
 * Star a file
 */
export const starFile = async (fileId) => {
  const API_URL = getApiUrl()
  if (!API_URL) return { success: false, message: 'API URL tidak dikonfigurasi' }

  try {
    const response = await fetch(`${API_URL}/quick-access/star/${fileId}`, {
      method: 'POST',
      headers: getAuthHeaders()
    })

    const data = await response.json()

    if (!response.ok) {
      return { success: false, message: data.message || 'Gagal star file' }
    }

    return { success: true, message: data.message, data: data.data }
  } catch (error) {
    console.error('Error starring file:', error)
    return { success: false, message: 'Terjadi kesalahan saat star file' }
  }
}

/**
 * Unstar a file
 */
export const unstarFile = async (fileId) => {
  const API_URL = getApiUrl()
  if (!API_URL) return { success: false, message: 'API URL tidak dikonfigurasi' }

  try {
    const response = await fetch(`${API_URL}/quick-access/star/${fileId}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    })

    const data = await response.json()

    if (!response.ok) {
      return { success: false, message: data.message || 'Gagal unstar file' }
    }

    return { success: true, message: data.message, data: data.data }
  } catch (error) {
    console.error('Error unstarring file:', error)
    return { success: false, message: 'Terjadi kesalahan saat unstar file' }
  }
}

/**
 * Log activity (for tracking Recent files)
 */
export const logActivity = async (fileId, activityType = 'view') => {
  const API_URL = getApiUrl()
  if (!API_URL) return { success: false, message: 'API URL tidak dikonfigurasi' }

  try {
    const response = await fetch(`${API_URL}/quick-access/activity`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ fileId, activityType })
    })

    const data = await response.json()

    if (!response.ok) {
      return { success: false, message: data.message || 'Gagal log activity' }
    }

    return { success: true, data: data.data }
  } catch (error) {
    console.error('Error logging activity:', error)
    return { success: false, message: 'Terjadi kesalahan saat log activity' }
  }
}

/**
 * Check if file is starred
 */
export const checkStarredStatus = async (fileId) => {
  const API_URL = getApiUrl()
  if (!API_URL) return { success: false, message: 'API URL tidak dikonfigurasi' }

  try {
    const response = await fetch(`${API_URL}/quick-access/star/${fileId}/check`, {
      headers: getAuthHeaders()
    })

    const data = await response.json()

    if (!response.ok) {
      return { success: false, message: data.message || 'Gagal check starred status' }
    }

    return { success: true, data: data.data }
  } catch (error) {
    console.error('Error checking starred status:', error)
    return { success: false, message: 'Terjadi kesalahan saat check starred status' }
  }
}

