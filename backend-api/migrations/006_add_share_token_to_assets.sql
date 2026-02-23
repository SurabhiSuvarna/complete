-- Add share_token and file_path columns to assets table for sharable certificate links
ALTER TABLE assets ADD COLUMN IF NOT EXISTS share_token VARCHAR(255) UNIQUE;
ALTER TABLE assets ADD COLUMN IF NOT EXISTS file_path VARCHAR(500);
CREATE INDEX IF NOT EXISTS idx_assets_share_token ON assets (share_token);
