-- Add consistency fields to WireGuard peers
CREATE TYPE "remnawave_peer_status" AS ENUM ('PENDING', 'ACTIVE', 'DELETING');

ALTER TABLE "remnawave_peers"
ADD COLUMN "peer_email" TEXT,
ADD COLUMN "public_key" TEXT,
ADD COLUMN "config_name" TEXT,
ADD COLUMN "status" "remnawave_peer_status" NOT NULL DEFAULT 'ACTIVE',
ADD COLUMN "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Backfill peer email and config name from the linked user username.
-- Public key is intentionally left NULL: it is derived from the stored
-- private key on first access and persisted then.
UPDATE "remnawave_peers" AS peer
SET "peer_email" = "users"."username" || '_' || peer."user_id",
    "config_name" = "users"."username" || '_' || peer."user_id"
FROM "users"
WHERE "users"."id" = peer."user_id"
  AND peer."peer_email" IS NULL;

ALTER TABLE "remnawave_peers" ALTER COLUMN "peer_email" SET NOT NULL;
ALTER TABLE "remnawave_peers" ALTER COLUMN "config_name" SET NOT NULL;
