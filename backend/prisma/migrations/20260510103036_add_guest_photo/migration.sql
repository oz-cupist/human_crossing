-- AlterTable
ALTER TABLE "venue" ALTER COLUMN "updatedAt" DROP DEFAULT;

-- CreateTable
CREATE TABLE "guest_photo" (
    "id" TEXT NOT NULL,
    "uploaderId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "caption" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "guest_photo_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "guest_photo_createdAt_idx" ON "guest_photo"("createdAt");

-- AddForeignKey
ALTER TABLE "guest_photo" ADD CONSTRAINT "guest_photo_uploaderId_fkey" FOREIGN KEY ("uploaderId") REFERENCES "players"("id") ON DELETE CASCADE ON UPDATE CASCADE;
