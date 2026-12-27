/*
  Warnings:

  - A unique constraint covering the columns `[yookassa_payment_id]` on the table `payments` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateTable
CREATE TABLE "yookassa_notifications" (
    "id" TEXT NOT NULL,
    "payment_id" TEXT NOT NULL,
    "event" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "amount" DECIMAL(65,30) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'RUB',
    "income_amount" DECIMAL(65,30),
    "payment_method" TEXT,
    "payload" JSONB NOT NULL,

    CONSTRAINT "yookassa_notifications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "yookassa_notifications_payment_id_event_key" ON "yookassa_notifications"("payment_id", "event");

-- CreateIndex
CREATE UNIQUE INDEX "payments_yookassa_payment_id_key" ON "payments"("yookassa_payment_id");

-- AddForeignKey
ALTER TABLE "yookassa_notifications" ADD CONSTRAINT "yookassa_notifications_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "payments"("yookassa_payment_id") ON DELETE CASCADE ON UPDATE CASCADE;
