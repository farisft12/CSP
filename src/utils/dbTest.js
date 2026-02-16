// Utility file to test database connection
// Run this file with: node src/utils/dbTest.js

import { testConnection, closePool } from '../config/database.js'

const runTest = async () => {
  console.log('Testing database connection...')
  const result = await testConnection()
  
  if (result.success) {
    console.log('✅', result.message)
  } else {
    console.error('❌', result.message)
  }
  
  await closePool()
  process.exit(result.success ? 0 : 1)
}

runTest()

