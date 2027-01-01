-- CreateEnum
CREATE TYPE "remnawave_peer_status" AS ENUM ('PENDING', 'ACTIVE', 'DELETING');

-- CreateTable
CREATE TABLE "remnawave_peers" (
    "id" TEXT NOT NULL,
    "user_id" INTEGER NOT NULL,
    "inbound_tag" TEXT NOT NULL,
    "peer_email" TEXT NOT NULL,
    "public_key" TEXT,
    "config_name" TEXT NOT NULL,
    "encrypted_private_key" TEXT NOT NULL,
    "status" "remnawave_peer_status" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "remnawave_peers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "remnawave_peers_inbound_tag_idx" ON "remnawave_peers"("inbound_tag");

-- CreateIndex
CREATE UNIQUE INDEX "remnawave_peers_user_id_inbound_tag_key" ON "remnawave_peers"("user_id", "inbound_tag");

-- AddForeignKey
ALTER TABLE "remnawave_peers" ADD CONSTRAINT "remnawave_peers_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
