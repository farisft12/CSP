-- Migration: Add Quick Access features (starred files, activity logs)
-- Description: Menambahkan tabel untuk starred files dan activity logs untuk Quick Access

-- Create starred_files table
CREATE TABLE IF NOT EXISTS starred_files (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    file_id INTEGER NOT NULL REFERENCES files(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    
    -- Ensure one user can only star a file once
    UNIQUE(user_id, file_id)
);

-- Create activity_logs table for tracking file access (for Recent files)
CREATE TABLE IF NOT EXISTS activity_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    file_id INTEGER NOT NULL REFERENCES files(id) ON DELETE CASCADE,
    activity_type VARCHAR(50) NOT NULL DEFAULT 'view', -- 'view', 'download', 'edit', 'share'
    activity_data JSONB, -- Additional data (optional)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_starred_files_user_id ON starred_files(user_id);
CREATE INDEX IF NOT EXISTS idx_starred_files_file_id ON starred_files(file_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_user_id ON activity_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_file_id ON activity_logs(file_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at ON activity_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_logs_user_created ON activity_logs(user_id, created_at DESC);

-- Add comments
COMMENT ON TABLE starred_files IS 'Tabel untuk menyimpan file yang di-star oleh user';
COMMENT ON COLUMN starred_files.user_id IS 'ID user yang melakukan star';
COMMENT ON COLUMN starred_files.file_id IS 'ID file yang di-star';

COMMENT ON TABLE activity_logs IS 'Tabel untuk tracking aktivitas user terhadap files (untuk Recent files)';
COMMENT ON COLUMN activity_logs.user_id IS 'ID user yang melakukan aktivitas';
COMMENT ON COLUMN activity_logs.file_id IS 'ID file yang diakses';
COMMENT ON COLUMN activity_logs.activity_type IS 'Jenis aktivitas: view, download, edit, share';
COMMENT ON COLUMN activity_logs.activity_data IS 'Data tambahan dalam format JSON (optional)';

