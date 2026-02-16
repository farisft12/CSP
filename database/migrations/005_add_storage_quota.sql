-- Migration: Add storage quota columns to users table
-- Description: Menambahkan kolom untuk tracking storage quota dan usage

-- Add storage quota columns
ALTER TABLE users
ADD COLUMN IF NOT EXISTS storage_quota BIGINT DEFAULT 10737418240, -- Default 10GB in bytes
ADD COLUMN IF NOT EXISTS storage_used BIGINT DEFAULT 0 NOT NULL; -- Storage used in bytes

-- Create index for storage queries
CREATE INDEX IF NOT EXISTS idx_users_storage_used ON users(storage_used);

-- Add comments
COMMENT ON COLUMN users.storage_quota IS 'Storage quota dalam bytes (default: 10GB = 10737418240 bytes)';
COMMENT ON COLUMN users.storage_used IS 'Storage yang sudah digunakan dalam bytes';

-- Update existing users to have default quota
UPDATE users SET storage_quota = 10737418240 WHERE storage_quota IS NULL;

