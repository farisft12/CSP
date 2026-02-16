-- Migration: Add verification and role columns to users table
-- Description: Menambahkan kolom untuk verifikasi admin dan role user

-- Add columns to users table
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS role VARCHAR(20) DEFAULT 'user' NOT NULL,
ADD COLUMN IF NOT EXISTS is_verified BOOLEAN DEFAULT false NOT NULL,
ADD COLUMN IF NOT EXISTS verified_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS verified_at TIMESTAMP;

-- Create index on role for faster lookups
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_is_verified ON users(is_verified);

-- Add check constraint for role
ALTER TABLE users 
ADD CONSTRAINT check_role CHECK (role IN ('user', 'admin'));

-- Update existing users to be verified (optional, untuk user yang sudah ada)
-- Uncomment jika ingin auto-verify user yang sudah ada
-- UPDATE users SET is_verified = true WHERE is_verified IS NULL;

COMMENT ON COLUMN users.role IS 'Role user: user atau admin';
COMMENT ON COLUMN users.is_verified IS 'Status verifikasi oleh admin (true = sudah diverifikasi, false = belum)';
COMMENT ON COLUMN users.verified_by IS 'ID admin yang melakukan verifikasi';
COMMENT ON COLUMN users.verified_at IS 'Timestamp ketika user diverifikasi';

