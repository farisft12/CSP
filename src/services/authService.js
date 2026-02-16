// Auth Service - Memanggil API backend untuk autentikasi
// API URL HARUS diambil dari environment variable VITE_API_URL
// Tidak ada hardcode atau fallback values untuk keamanan

// Get API URL from environment variable (required)
const getApiUrl = () => {
  const apiUrl = import.meta.env.VITE_API_URL
  if (!apiUrl) {
    console.error('❌ Error: VITE_API_URL tidak ditemukan di environment variables')
    console.error('   Pastikan file .env sudah dikonfigurasi dengan VITE_API_URL')
    console.error('   Lihat .env.example untuk referensi')
    console.error('   Restart development server setelah menambahkan VITE_API_URL ke .env')
    return null
  }
  return apiUrl
}

/**
 * Login user
 * @param {string} email - Email user
 * @param {string} password - Password user
 * @returns {Promise<Object>} - Response dengan success, token, user, dan message
 */
export const login = async (email, password) => {
  const API_URL = getApiUrl()
  if (!API_URL) {
    return {
      success: false,
      message: 'Konfigurasi API tidak ditemukan. Pastikan VITE_API_URL sudah di-set di file .env dan restart development server.'
    }
  }

  try {
    const response = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    })

    // Parse response JSON
    let data
    try {
      data = await response.json()
    } catch (parseError) {
      console.error('Error parsing response:', parseError)
      return {
        success: false,
        message: 'Terjadi kesalahan saat memproses response dari server.'
      }
    }

    // Cek status response
    if (!response.ok) {
      // Handle 403 Forbidden (user belum diverifikasi)
      if (response.status === 403) {
        console.log('⚠️  Login blocked: User belum diverifikasi')
        return {
          success: false,
          message: data.message || 'Akun Anda belum diverifikasi oleh admin. Silakan tunggu verifikasi terlebih dahulu.'
        }
      }
      
      // Handle 401 Unauthorized (email/password salah)
      if (response.status === 401) {
        return {
          success: false,
          message: data.message || 'Email atau password salah.'
        }
      }
      
      // Handle error lainnya
      return {
        success: false,
        message: data.message || 'Login gagal. Silakan coba lagi.'
      }
    }

    // Response OK - pastikan data.success adalah true
    if (data.success === true && data.token && data.user) {
      // Pastikan user sudah diverifikasi (double check)
      // Handle berbagai format boolean (true, "true", 1, dll)
      const isVerified = data.user.is_verified === true || data.user.is_verified === 'true' || data.user.is_verified === 1
      
      if (!isVerified) {
        console.log('⚠️  Login blocked: User belum diverifikasi (dari response)', {
          is_verified: data.user.is_verified,
          type: typeof data.user.is_verified
        })
        return {
          success: false,
          message: 'Akun Anda belum diverifikasi oleh admin. Silakan tunggu verifikasi terlebih dahulu.'
        }
      }
      
      console.log('✅ Login success: User sudah diverifikasi', {
        email: data.user.email,
        is_verified: data.user.is_verified,
        type: typeof data.user.is_verified
      })
      
      return data
    }

    // Response OK tapi format tidak valid
    return {
      success: false,
      message: data.message || 'Format response tidak valid.'
    }
  } catch (error) {
    console.error('Login error:', error)
    return {
      success: false,
      message: 'Terjadi kesalahan saat menghubungi server. Pastikan backend server berjalan.'
    }
  }
}

/**
 * Register user baru
 * @param {string} name - Nama user
 * @param {string} email - Email user
 * @param {string} password - Password user
 * @returns {Promise<Object>} - Response dengan success, token, user, dan message
 */
export const register = async (name, email, password) => {
  const API_URL = getApiUrl()
  if (!API_URL) {
    return {
      success: false,
      message: 'Konfigurasi API tidak ditemukan. Pastikan VITE_API_URL sudah di-set di file .env dan restart development server.'
    }
  }

  try {
    const response = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name, email, password }),
    })

    const data = await response.json()

    if (!response.ok) {
      return {
        success: false,
        message: data.message || 'Registrasi gagal. Silakan coba lagi.'
      }
    }

    return data
  } catch (error) {
    console.error('Register error:', error)
    return {
      success: false,
      message: 'Terjadi kesalahan saat menghubungi server. Pastikan backend server berjalan.'
    }
  }
}

/**
 * Logout user
 * Menghapus token dan user data dari localStorage
 */
export const logout = () => {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
}

/**
 * Cek apakah user sudah login dan diverifikasi
 * @returns {Promise<boolean>} - True jika user sudah login dan diverifikasi
 */
export const isAuthenticated = async () => {
  const token = localStorage.getItem('token')
  if (!token) {
    return false
  }

  // Validasi token dengan backend untuk cek status verifikasi
  try {
    const API_URL = getApiUrl()
    if (!API_URL) {
      return false
    }

    const response = await fetch(`${API_URL}/auth/me`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    })

    if (!response.ok) {
      // Token tidak valid atau user belum diverifikasi
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      return false
    }

    const data = await response.json()
    
    // Cek apakah user sudah diverifikasi
    if (data.success && data.user && data.user.is_verified === true) {
      // Update user data di localStorage
      localStorage.setItem('user', JSON.stringify(data.user))
      return true
    }

    // User belum diverifikasi
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    return false
  } catch (error) {
    console.error('Auth check error:', error)
    return false
  }
}

/**
 * Cek apakah user sudah login (synchronous, untuk quick check)
 * @returns {boolean} - True jika token ada (tanpa validasi)
 */
export const hasToken = () => {
  const token = localStorage.getItem('token')
  return !!token
}

/**
 * Get current user dari localStorage
 * @returns {Object|null} - User object atau null
 */
export const getCurrentUser = () => {
  const user = localStorage.getItem('user')
  return user ? JSON.parse(user) : null
}

