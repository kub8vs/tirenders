CREATE TABLE "ClosedDay" (
  "date" TEXT NOT NULL,
  "note" TEXT,
  "createdBy" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ClosedDay_pkey" PRIMARY KEY ("date")
);
