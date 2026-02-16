// Frontend service for Share API calls

const getApiUrl = () => {
  const apiUrl = import.meta.env.VITE_API_URL
  if (!apiUrl) {
    console.error('❌ VITE_API_URL tidak ditemukan di environment variables')
    console.error('   Pastikan file .env sudah dikonfigurasi dengan benar')
    return null
  }
  return apiUrl
}

/**
 * Create share link for file
 */
export const createShare = async (fileId, options = {}) => {
  const API_URL = getApiUrl()
  if (!API_URL) {
    return { success: false, message: 'API URL tidak dikonfigurasi' }
  }

  const token = localStorage.getItem('token')
  if (!token) {
    return { success: false, message: 'Token tidak ditemukan' }
  }

  try {
    const response = await fetch(`${API_URL}/api/shares`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        fileId,
        password: options.password || null,
        permission: options.permission || 'read',
        expiryDays: options.expiryDays || 'never',
        maxDownloads: options.maxDownloads || null
      })
    })

    const data = await response.json()

    if (!response.ok) {
      return { success: false, message: data.message || 'Gagal membuat share link' }
    }

    return { success: true, data: data.data, message: data.message }
  } catch (error) {
    console.error('Error creating share:', error)
    return { success: false, message: 'Terjadi kesalahan saat membuat share link' }
  }
}

/**
 * Get all share links for a file
 */
export const getFileShares = async (fileId) => {
  const API_URL = getApiUrl()
  if (!API_URL) {
    return { success: false, message: 'API URL tidak dikonfigurasi' }
  }

  const token = localStorage.getItem('token')
  if (!token) {
    return { success: false, message: 'Token tidak ditemukan' }
  }

  try {
    const response = await fetch(`${API_URL}/api/shares/file/${fileId}`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })

    const data = await response.json()

    if (!response.ok) {
      return { success: false, message: data.message || 'Gagal mengambil share links' }
    }

    return { success: true, data: data.data }
  } catch (error) {
    console.error('Error getting file shares:', error)
    return { success: false, message: 'Terjadi kesalahan saat mengambil share links' }
  }
}

/**
 * Get all shares created by user
 */
export const getUserShares = async () => {
  const API_URL = getApiUrl()
  if (!API_URL) {
    return { success: false, message: 'API URL tidak dikonfigurasi' }
  }

  const token = localStorage.getItem('token')
  if (!token) {
    return { success: false, message: 'Token tidak ditemukan' }
  }

  try {
    const response = await fetch(`${API_URL}/api/shares`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })

    const data = await response.json()

    if (!response.ok) {
      return { success: false, message: data.message || 'Gagal mengambil share links' }
    }

    return { success: true, data: data.data }
  } catch (error) {
    console.error('Error getting user shares:', error)
    return { success: false, message: 'Terjadi kesalahan saat mengambil share links' }
  }
}

/**
 * Revoke share link
 */
export const revokeShare = async (shareId) => {
  const API_URL = getApiUrl()
  if (!API_URL) {
    return { success: false, message: 'API URL tidak dikonfigurasi' }
  }

  const token = localStorage.getItem('token')
  if (!token) {
    return { success: false, message: 'Token tidak ditemukan' }
  }

  try {
    const response = await fetch(`${API_URL}/api/shares/${shareId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })

    const data = await response.json()

    if (!response.ok) {
      return { success: false, message: data.message || 'Gagal revoke share link' }
    }

    return { success: true, message: data.message }
  } catch (error) {
    console.error('Error revoking share:', error)
    return { success: false, message: 'Terjadi kesalahan saat revoke share link' }
  }
}

/**
 * Update share link settings
 */
export const updateShare = async (shareId, options = {}) => {
  const API_URL = getApiUrl()
  if (!API_URL) {
    return { success: false, message: 'API URL tidak dikonfigurasi' }
  }

  const token = localStorage.getItem('token')
  if (!token) {
    return { success: false, message: 'Token tidak ditemukan' }
  }

  try {
    const response = await fetch(`${API_URL}/api/shares/${shareId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        password: options.password || null,
        permission: options.permission,
        expiryDays: options.expiryDays,
        maxDownloads: options.maxDownloads
      })
    })

    const data = await response.json()

    if (!response.ok) {
      return { success: false, message: data.message || 'Gagal update share link' }
    }

    return { success: true, data: data.data, message: data.message }
  } catch (error) {
    console.error('Error updating share:', error)
    return { success: false, message: 'Terjadi kesalahan saat update share link' }
  }
}

/**
 * Get public share information (no auth required)
 */
export const getPublicShare = async (token) => {
  const API_URL = getApiUrl()
  if (!API_URL) {
    return { success: false, message: 'API URL tidak dikonfigurasi' }
  }

  try {
    const response = await fetch(`${API_URL}/api/shares/public/${token}`)

    const data = await response.json()

    if (!response.ok) {
      return { success: false, message: data.message || 'Share link tidak ditemukan' }
    }

    return { success: true, data: data.data }
  } catch (error) {
    console.error('Error getting public share:', error)
    return { success: false, message: 'Terjadi kesalahan saat mengambil informasi share' }
  }
}

/**
 * Verify share password (no auth required)
 */
export const verifySharePassword = async (token, password) => {
  const API_URL = getApiUrl()
  if (!API_URL) {
    return { success: false, message: 'API URL tidak dikonfigurasi' }
  }

  try {
    const response = await fetch(`${API_URL}/api/shares/public/${token}/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ password })
    })

    const data = await response.json()

    if (!response.ok) {
      return { success: false, message: data.message || 'Password tidak valid' }
    }

    return { success: true, message: data.message }
  } catch (error) {
    console.error('Error verifying share password:', error)
    return { success: false, message: 'Terjadi kesalahan saat verifikasi password' }
  }
}

