-- CreateTable
CREATE TABLE "remnawave_peers" (
    "id" TEXT NOT NULL,
    "user_id" INTEGER NOT NULL,
    "inbound_uuid" TEXT NOT NULL,
    "inbound_tag" TEXT NOT NULL,
    "encrypted_private_key" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "remnawave_peers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "remnawave_peers_inbound_uuid_idx" ON "remnawave_peers"("inbound_uuid");

-- CreateIndex
CREATE UNIQUE INDEX "remnawave_peers_user_id_inbound_uuid_key" ON "remnawave_peers"("user_id", "inbound_uuid");

-- AddForeignKey
ALTER TABLE "remnawave_peers" ADD CONSTRAINT "remnawave_peers_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
