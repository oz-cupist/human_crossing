-- CreateTable
CREATE TABLE "wedding_account" (
    "id" TEXT NOT NULL,
    "weddingId" TEXT NOT NULL,
    "side" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "bank" TEXT NOT NULL,
    "accountNumber" TEXT NOT NULL,
    "holder" TEXT NOT NULL,
    "kakaopayUrl" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "wedding_account_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "wedding_account_weddingId_side_sortOrder_idx" ON "wedding_account"("weddingId", "side", "sortOrder");

-- AddForeignKey
ALTER TABLE "wedding_account" ADD CONSTRAINT "wedding_account_weddingId_fkey" FOREIGN KEY ("weddingId") REFERENCES "wedding"("id") ON DELETE CASCADE ON UPDATE CASCADE;
