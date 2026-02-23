-- 007_remove_file_path_from_assets.sql
-- Remove file_path column from assets table as we're using IPFS-only approach

ALTER TABLE assets DROP COLUMN IF EXISTS file_path;
