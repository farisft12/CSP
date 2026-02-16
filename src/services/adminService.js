// Admin Service - API calls untuk admin operations
// API URL diambil dari environment variable VITE_API_URL

const getApiUrl = () => {
  const apiUrl = import.meta.env.VITE_API_URL
  if (!apiUrl) {
    console.error('❌ Error: VITE_API_URL tidak ditemukan di environment variables')
    return null
  }
  return apiUrl
}

/**
 * Get pending users (belum diverifikasi)
 * @returns {Promise<Object>} - Response dengan success, users, dan message
 */
export const getPendingUsers = async () => {
  const API_URL = getApiUrl()
  if (!API_URL) {
    return {
      success: false,
      message: 'Konfigurasi API tidak ditemukan'
    }
  }

  try {
    const token = localStorage.getItem('token')
    if (!token) {
      return {
        success: false,
        message: 'Token tidak ditemukan. Silakan login terlebih dahulu.'
      }
    }

    const response = await fetch(`${API_URL}/admin/users/pending`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    })

    const data = await response.json()

    if (!response.ok) {
      return {
        success: false,
        message: data.message || 'Gagal mengambil data user yang belum diverifikasi'
      }
    }

    return data
  } catch (error) {
    console.error('Get pending users error:', error)
    return {
      success: false,
      message: 'Terjadi kesalahan saat menghubungi server'
    }
  }
}

/**
 * Get all users
 * @returns {Promise<Object>} - Response dengan success, users, dan message
 */
export const getAllUsers = async () => {
  const API_URL = getApiUrl()
  if (!API_URL) {
    return {
      success: false,
      message: 'Konfigurasi API tidak ditemukan'
    }
  }

  try {
    const token = localStorage.getItem('token')
    if (!token) {
      return {
        success: false,
        message: 'Token tidak ditemukan. Silakan login terlebih dahulu.'
      }
    }

    const response = await fetch(`${API_URL}/admin/users`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    })

    const data = await response.json()

    if (!response.ok) {
      return {
        success: false,
        message: data.message || 'Gagal mengambil data semua user'
      }
    }

    return data
  } catch (error) {
    console.error('Get all users error:', error)
    return {
      success: false,
      message: 'Terjadi kesalahan saat menghubungi server'
    }
  }
}

/**
 * Verify user by admin
 * @param {number} userId - User ID yang akan diverifikasi
 * @returns {Promise<Object>} - Response dengan success, user, dan message
 */
export const verifyUser = async (userId) => {
  const API_URL = getApiUrl()
  if (!API_URL) {
    return {
      success: false,
      message: 'Konfigurasi API tidak ditemukan'
    }
  }

  try {
    const token = localStorage.getItem('token')
    if (!token) {
      return {
        success: false,
        message: 'Token tidak ditemukan. Silakan login terlebih dahulu.'
      }
    }

    const response = await fetch(`${API_URL}/admin/users/${userId}/verify`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    })

    const data = await response.json()

    if (!response.ok) {
      return {
        success: false,
        message: data.message || 'Gagal memverifikasi user'
      }
    }

    return data
  } catch (error) {
    console.error('Verify user error:', error)
    return {
      success: false,
      message: 'Terjadi kesalahan saat menghubungi server'
    }
  }
}

/**
 * Reject/Unverify user
 * @param {number} userId - User ID yang akan di-reject
 * @returns {Promise<Object>} - Response dengan success, user, dan message
 */
export const rejectUser = async (userId) => {
  const API_URL = getApiUrl()
  if (!API_URL) {
    return {
      success: false,
      message: 'Konfigurasi API tidak ditemukan'
    }
  }

  try {
    const token = localStorage.getItem('token')
    if (!token) {
      return {
        success: false,
        message: 'Token tidak ditemukan. Silakan login terlebih dahulu.'
      }
    }

    const response = await fetch(`${API_URL}/admin/users/${userId}/reject`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    })

    const data = await response.json()

    if (!response.ok) {
      return {
        success: false,
        message: data.message || 'Gagal menolak verifikasi user'
      }
    }

    return data
  } catch (error) {
    console.error('Reject user error:', error)
    return {
      success: false,
      message: 'Terjadi kesalahan saat menghubungi server'
    }
  }
}

