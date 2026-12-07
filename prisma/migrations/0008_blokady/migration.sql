CREATE TABLE "SimBlock" (
    "id" TEXT NOT NULL,
    "simulatorId" TEXT NOT NULL,
    "start" TIMESTAMP(3) NOT NULL,
    "end" TIMESTAMP(3) NOT NULL,
    "note" TEXT,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SimBlock_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "SimBlock_end_idx" ON "SimBlock"("end");
