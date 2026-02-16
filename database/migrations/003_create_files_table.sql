-- Migration: Create files table
-- Description: Tabel untuk menyimpan informasi files dan folders

-- Create files table
CREATE TABLE IF NOT EXISTS files (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    path VARCHAR(1000) NOT NULL DEFAULT '/',
    full_path TEXT NOT NULL, -- Full path untuk tracking hierarchy
    size BIGINT DEFAULT 0, -- Size dalam bytes (0 untuk folder)
    mime_type VARCHAR(100), -- MIME type (NULL untuk folder)
    is_folder BOOLEAN DEFAULT false NOT NULL,
    parent_id INTEGER REFERENCES files(id) ON DELETE CASCADE, -- NULL untuk root folder
    file_url TEXT, -- URL untuk mengakses file (jika ada)
    file_path TEXT, -- Path fisik file di storage (jika ada)
    deleted_at TIMESTAMP, -- Soft delete (NULL jika belum dihapus)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    
    -- Constraints
    CONSTRAINT check_folder_size CHECK (
        (is_folder = true AND size = 0) OR 
        (is_folder = false AND size >= 0)
    )
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_files_user_id ON files(user_id);
CREATE INDEX IF NOT EXISTS idx_files_parent_id ON files(parent_id);
CREATE INDEX IF NOT EXISTS idx_files_path ON files(path);
CREATE INDEX IF NOT EXISTS idx_files_deleted_at ON files(deleted_at);
CREATE INDEX IF NOT EXISTS idx_files_user_path ON files(user_id, path) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_files_user_trash ON files(user_id, deleted_at) WHERE deleted_at IS NOT NULL;

-- Create trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_files_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_files_updated_at ON files;
CREATE TRIGGER trigger_update_files_updated_at
    BEFORE UPDATE ON files
    FOR EACH ROW
    EXECUTE FUNCTION update_files_updated_at();

-- Add comments
COMMENT ON TABLE files IS 'Tabel untuk menyimpan informasi files dan folders';
COMMENT ON COLUMN files.user_id IS 'ID user pemilik file/folder';
COMMENT ON COLUMN files.name IS 'Nama file/folder';
COMMENT ON COLUMN files.path IS 'Path relatif dari root (contoh: /, /documents, /photos)';
COMMENT ON COLUMN files.full_path IS 'Full path lengkap dengan hierarchy (contoh: /documents/project/file.pdf)';
COMMENT ON COLUMN files.size IS 'Ukuran file dalam bytes (0 untuk folder)';
COMMENT ON COLUMN files.mime_type IS 'MIME type file (contoh: image/jpeg, application/pdf)';
COMMENT ON COLUMN files.is_folder IS 'true jika ini folder, false jika file';
COMMENT ON COLUMN files.parent_id IS 'ID folder parent (NULL untuk root)';
COMMENT ON COLUMN files.file_url IS 'URL untuk mengakses file melalui web';
COMMENT ON COLUMN files.file_path IS 'Path fisik file di storage server';
COMMENT ON COLUMN files.deleted_at IS 'Timestamp ketika file dipindahkan ke trash (NULL jika masih aktif)';

