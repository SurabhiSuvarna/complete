-- Add wallet_address and wallet_nonce to users for wallet-based auth
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS wallet_address VARCHAR(255),
  ADD COLUMN IF NOT EXISTS wallet_nonce TEXT;

CREATE INDEX IF NOT EXISTS idx_users_wallet_address ON users (wallet_address);
ALTER TABLE users
  ALTER COLUMN wallet_address DROP NOT NULL; -- keep nullable for email users

-- Make wallet_address unique (nullable columns with unique index allow multiple NULLs)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND indexname = 'ux_users_wallet_address'
  ) THEN
    EXECUTE 'CREATE UNIQUE INDEX ux_users_wallet_address ON users (wallet_address)';
  END IF;
END$$;