import pkg from 'pg'
import dotenv from 'dotenv'

// Load environment variables
dotenv.config()

const { Pool } = pkg

// Database configuration
// Semua konfigurasi HARUS diambil dari environment variables
// Tidak ada hardcode atau fallback values untuk keamanan

// Validasi semua environment variables yang diperlukan
const requiredEnvVars = ['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD']
const missingVars = requiredEnvVars.filter(varName => !process.env[varName])

if (missingVars.length > 0) {
  console.error('❌ Error: Database configuration tidak lengkap di environment variables')
  console.error(`   Variabel yang hilang: ${missingVars.join(', ')}`)
  console.error('   Pastikan file .env sudah dikonfigurasi dengan benar')
  console.error('   Lihat .env.example untuk referensi')
  process.exit(1)
}

const pool = new Pool({
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT, 10),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  max: 20, // Maximum number of clients in the pool
  idleTimeoutMillis: 30000, // Close idle clients after 30 seconds
  connectionTimeoutMillis: 2000, // Return an error after 2 seconds if connection cannot be established
})

// Test database connection
pool.on('connect', () => {
  console.log('✅ Connected to PostgreSQL database')
})

pool.on('error', (err) => {
  console.error('❌ Unexpected error on idle client', err)
  process.exit(-1)
})

// Helper function to execute queries
export const query = async (text, params) => {
  const start = Date.now()
  try {
    const res = await pool.query(text, params)
    const duration = Date.now() - start
    console.log('Executed query', { text, duration, rows: res.rowCount })
    return res
  } catch (error) {
    console.error('Database query error:', error)
    throw error
  }
}

// Helper function to get a client from the pool
export const getClient = async () => {
  const client = await pool.connect()
  const query = client.query
  const release = client.release
  
  // Set a timeout of 5 seconds
  const timeout = setTimeout(() => {
    console.error('A client has been checked out for more than 5 seconds!')
  }, 5000)
  
  // Monkey patch the query method to log the query
  client.query = (...args) => {
    client.lastQuery = args
    return query.apply(client, args)
  }
  
  client.release = () => {
    clearTimeout(timeout)
    client.query = query
    client.release = release
    return release.apply(client)
  }
  
  return client
}

// Test connection function
export const testConnection = async () => {
  try {
    const result = await query('SELECT NOW()')
    console.log('Database connection test successful:', result.rows[0])
    return { success: true, message: 'Database connected successfully' }
  } catch (error) {
    console.error('Database connection test failed:', error)
    return { success: false, message: error.message }
  }
}

// Close pool (useful for graceful shutdown)
export const closePool = async () => {
  await pool.end()
  console.log('Database pool closed')
}

export default pool

