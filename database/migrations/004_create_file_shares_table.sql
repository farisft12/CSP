-- Migration: Create file_shares table
-- Description: Tabel untuk menyimpan informasi share links untuk files dan folders

-- Create file_shares table
CREATE TABLE IF NOT EXISTS file_shares (
    id SERIAL PRIMARY KEY,
    file_id INTEGER NOT NULL REFERENCES files(id) ON DELETE CASCADE,
    shared_by INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    share_token VARCHAR(255) UNIQUE NOT NULL, -- Unique token untuk share link
    is_public BOOLEAN DEFAULT true NOT NULL, -- Public atau private share
    password_hash VARCHAR(255), -- Optional password protection (hashed)
    permission VARCHAR(20) DEFAULT 'read' NOT NULL, -- 'read' atau 'read-write'
    expires_at TIMESTAMP, -- NULL = never expires
    max_downloads INTEGER, -- NULL = unlimited
    download_count INTEGER DEFAULT 0 NOT NULL, -- Counter untuk tracking downloads
    is_active BOOLEAN DEFAULT true NOT NULL, -- Untuk revoke share
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    
    -- Constraints
    CONSTRAINT check_permission CHECK (permission IN ('read', 'read-write'))
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_file_shares_file_id ON file_shares(file_id);
CREATE INDEX IF NOT EXISTS idx_file_shares_shared_by ON file_shares(shared_by);
CREATE INDEX IF NOT EXISTS idx_file_shares_token ON file_shares(share_token);
CREATE INDEX IF NOT EXISTS idx_file_shares_active ON file_shares(is_active);
CREATE INDEX IF NOT EXISTS idx_file_shares_expires ON file_shares(expires_at) WHERE expires_at IS NOT NULL;

-- Create trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_file_shares_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_file_shares_updated_at ON file_shares;
CREATE TRIGGER trigger_update_file_shares_updated_at
    BEFORE UPDATE ON file_shares
    FOR EACH ROW
    EXECUTE FUNCTION update_file_shares_updated_at();

-- Add comments
COMMENT ON TABLE file_shares IS 'Tabel untuk menyimpan informasi share links untuk files dan folders';
COMMENT ON COLUMN file_shares.file_id IS 'ID file atau folder yang di-share';
COMMENT ON COLUMN file_shares.shared_by IS 'ID user yang membuat share link';
COMMENT ON COLUMN file_shares.share_token IS 'Unique token untuk mengakses share link (digunakan di URL)';
COMMENT ON COLUMN file_shares.is_public IS 'Apakah share link dapat diakses tanpa password';
COMMENT ON COLUMN file_shares.password_hash IS 'Hashed password untuk proteksi share link (optional)';
COMMENT ON COLUMN file_shares.permission IS 'Permission level: read (read-only) atau read-write';
COMMENT ON COLUMN file_shares.expires_at IS 'Timestamp ketika share link expired (NULL = never expires)';
COMMENT ON COLUMN file_shares.max_downloads IS 'Maximum number of downloads allowed (NULL = unlimited)';
COMMENT ON COLUMN file_shares.download_count IS 'Counter untuk tracking jumlah downloads';
COMMENT ON COLUMN file_shares.is_active IS 'Apakah share link masih aktif (dapat di-revoke)';

