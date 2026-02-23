-- Add wrapped_key column to store the server-decryptable wrapped key
ALTER TABLE assets
ADD COLUMN wrapped_key TEXT NULL;

-- Create index for faster lookups if needed
CREATE INDEX idx_assets_wrapped_key ON assets(wrapped_key) WHERE wrapped_key IS NOT NULL;
