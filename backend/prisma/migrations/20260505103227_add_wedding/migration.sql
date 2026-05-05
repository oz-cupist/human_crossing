-- CreateTable
CREATE TABLE "wedding" (
    "id" TEXT NOT NULL DEFAULT 'main',
    "groomName" TEXT NOT NULL DEFAULT '',
    "brideName" TEXT NOT NULL DEFAULT '',
    "weddingDate" TIMESTAMP(3),
    "venueName" TEXT NOT NULL DEFAULT '',
    "venueAddress" TEXT NOT NULL DEFAULT '',
    "heroImageUrl" TEXT NOT NULL DEFAULT '',
    "gallerySerialized" TEXT NOT NULL DEFAULT '',
    "groomMessage" TEXT NOT NULL DEFAULT '',
    "brideMessage" TEXT NOT NULL DEFAULT '',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "wedding_pkey" PRIMARY KEY ("id")
);
