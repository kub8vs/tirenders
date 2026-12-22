CREATE TABLE "SalonRule" (
  "id" TEXT NOT NULL,
  "kind" TEXT NOT NULL,
  "dateFrom" TEXT NOT NULL,
  "dateTo" TEXT NOT NULL,
  "weekdays" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
  "open" TEXT,
  "close" TEXT,
  "note" TEXT,
  "message" TEXT,
  "messageDays" INTEGER NOT NULL DEFAULT 7,
  "createdBy" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SalonRule_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "SalonRule_dateTo_idx" ON "SalonRule"("dateTo");

-- Dotychczasowe zamknięte dni przechodzą do reguł (cały dzień zamknięty).
INSERT INTO "SalonRule" ("id", "kind", "dateFrom", "dateTo", "note", "createdBy", "createdAt")
SELECT 'cd_' || "date", 'CLOSED', "date", "date", "note", "createdBy", "createdAt" FROM "ClosedDay";

DROP TABLE "ClosedDay";
