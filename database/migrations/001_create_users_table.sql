-- Migration: Create users table
-- Description: Tabel untuk menyimpan data user aplikasi cloud storage

-- Drop table if exists (untuk development)
DROP TABLE IF EXISTS users CASCADE;

-- Create users table
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create index on email for faster lookups
CREATE INDEX idx_users_email ON users(email);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger to automatically update updated_at
CREATE TRIGGER update_users_updated_at 
  BEFORE UPDATE ON users 
  FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();

-- Insert sample data (optional, untuk testing)
-- Password: password123 (harus di-hash di aplikasi)
-- INSERT INTO users (name, email, password) VALUES 
-- ('Admin User', 'admin@example.com', '$2b$10$example_hashed_password'),
-- ('Test User', 'test@example.com', '$2b$10$example_hashed_password');

COMMENT ON TABLE users IS 'Tabel untuk menyimpan data pengguna aplikasi';
COMMENT ON COLUMN users.id IS 'Primary key, auto increment';
COMMENT ON COLUMN users.name IS 'Nama lengkap pengguna';
COMMENT ON COLUMN users.email IS 'Email pengguna (unique)';
COMMENT ON COLUMN users.password IS 'Password yang sudah di-hash';
COMMENT ON COLUMN users.created_at IS 'Timestamp ketika user dibuat';
COMMENT ON COLUMN users.updated_at IS 'Timestamp ketika user terakhir diupdate';

