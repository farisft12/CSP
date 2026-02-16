// Database Setup Script
// Menjalankan migration untuk membuat tabel users
// Usage: node database/setup.js

import pkg from 'pg'
import dotenv from 'dotenv'
import { readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

dotenv.config()

const { Pool } = pkg
const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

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
})

const runMigration = async () => {
  const client = await pool.connect()
  
  try {
    console.log('🔄 Running migrations...')
    
    // Migration 1: Create users table
    console.log('📝 Running migration 001: Create users table...')
    const sqlFile1 = join(__dirname, 'migrations', '001_create_users_table.sql')
    const sql1 = readFileSync(sqlFile1, 'utf8')
    await client.query(sql1)
    console.log('✅ Migration 001 completed')
    
    // Migration 2: Add verification and role columns
    console.log('📝 Running migration 002: Add verification and role...')
    const sqlFile2 = join(__dirname, 'migrations', '002_add_verification_and_role.sql')
    const sql2 = readFileSync(sqlFile2, 'utf8')
    await client.query(sql2)
    console.log('✅ Migration 002 completed')
    
    // Migration 3: Create files table
    console.log('📝 Running migration 003: Create files table...')
    const sqlFile3 = join(__dirname, 'migrations', '003_create_files_table.sql')
    const sql3 = readFileSync(sqlFile3, 'utf8')
    await client.query(sql3)
    console.log('✅ Migration 003 completed')
    
    // Migration 4: Create file_shares table
    console.log('📝 Running migration 004: Create file_shares table...')
    const sqlFile4 = join(__dirname, 'migrations', '004_create_file_shares_table.sql')
    const sql4 = readFileSync(sqlFile4, 'utf8')
    await client.query(sql4)
    console.log('✅ Migration 004 completed')
    
    // Migration 5: Add storage quota columns
    console.log('📝 Running migration 005: Add storage quota columns...')
    const sqlFile5 = join(__dirname, 'migrations', '005_add_storage_quota.sql')
    const sql5 = readFileSync(sqlFile5, 'utf8')
    await client.query(sql5)
    console.log('✅ Migration 005 completed')
    
    // Migration 6: Add Quick Access features
    console.log('📝 Running migration 006: Add Quick Access features...')
    const sqlFile6 = join(__dirname, 'migrations', '006_add_quick_access_features.sql')
    const sql6 = readFileSync(sqlFile6, 'utf8')
    await client.query(sql6)
    console.log('✅ Migration 006 completed')
    
    console.log('✅ All migrations completed successfully!')
    console.log('📊 Tables "users", "files", "file_shares", "starred_files", and "activity_logs" created')
    
  } catch (error) {
    console.error('❌ Migration failed:', error.message)
    process.exit(1)
  } finally {
    client.release()
    await pool.end()
  }
}

// Run migration
runMigration()

