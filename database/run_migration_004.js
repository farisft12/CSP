// Script untuk menjalankan migration 004 saja
import pkg from 'pg'
import dotenv from 'dotenv'
import { readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

dotenv.config()

const { Pool } = pkg
const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

const requiredEnvVars = ['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD']
const missingVars = requiredEnvVars.filter(varName => !process.env[varName])

if (missingVars.length > 0) {
  console.error('❌ Error: Database configuration tidak lengkap di environment variables')
  console.error(`   Variabel yang hilang: ${missingVars.join(', ')}`)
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
    console.log('🔄 Running migration 004: Create file_shares table...')
    
    const sqlFile = join(__dirname, 'migrations', '004_create_file_shares_table.sql')
    const sql = readFileSync(sqlFile, 'utf8')
    await client.query(sql)
    
    console.log('✅ Migration 004 completed successfully!')
    console.log('📊 Table "file_shares" has been created')
    
  } catch (error) {
    console.error('❌ Migration failed:', error.message)
    if (error.message.includes('already exists')) {
      console.log('ℹ️  Table mungkin sudah ada, ini normal jika migration sudah pernah dijalankan')
    }
    process.exit(1)
  } finally {
    client.release()
    await pool.end()
  }
}

runMigration()

