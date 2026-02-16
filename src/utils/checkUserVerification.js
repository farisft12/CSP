// Script untuk cek status verifikasi user
// Run: node src/utils/checkUserVerification.js

import { query, closePool } from '../config/database.js'

const checkUsers = async () => {
  try {
    console.log('🔍 Mengecek status verifikasi user...\n')
    
    // Query semua users
    const result = await query(
      'SELECT id, name, email, role, is_verified, verified_at, created_at FROM users ORDER BY id ASC'
    )
    
    if (result.rows.length === 0) {
      console.log('❌ Tidak ada data user di database')
    } else {
      console.log(`✅ Ditemukan ${result.rows.length} user(s):\n`)
      console.log('┌─────┬─────────────────────┬──────────────────────────┬──────────┬─────────────┬─────────────────────┐')
      console.log('│ ID  │ Name                 │ Email                    │ Role     │ Verified    │ Created At          │')
      console.log('├─────┼─────────────────────┼──────────────────────────┼──────────┼─────────────┼─────────────────────┤')
      
      result.rows.forEach(user => {
        const id = String(user.id).padEnd(3)
        const name = (user.name || '').substring(0, 19).padEnd(19)
        const email = (user.email || '').substring(0, 24).padEnd(24)
        const role = (user.role || 'user').padEnd(8)
        const verified = user.is_verified ? '✅ Yes' : '❌ No'
        const verifiedStr = verified.padEnd(11)
        const createdAt = new Date(user.created_at).toLocaleString('id-ID').substring(0, 19).padEnd(19)
        console.log(`│ ${id} │ ${name} │ ${email} │ ${role} │ ${verifiedStr} │ ${createdAt} │`)
      })
      
      console.log('└─────┴─────────────────────┴──────────────────────────┴──────────┴─────────────┴─────────────────────┘')
      
      // Cek user yang belum diverifikasi
      const unverified = result.rows.filter(u => !u.is_verified)
      if (unverified.length > 0) {
        console.log(`\n⚠️  ${unverified.length} user(s) belum diverifikasi:`)
        unverified.forEach(u => {
          console.log(`   - ${u.name} (${u.email})`)
        })
      }
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message)
  } finally {
    await closePool()
    process.exit(0)
  }
}

checkUsers()

