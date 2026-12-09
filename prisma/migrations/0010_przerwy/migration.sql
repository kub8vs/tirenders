-- Przerwa po jeździe zależy od jej długości (klient 9.12.2026):
-- do 15 min -> 5 min, 30/60 min -> 10 min, 90/120 min i dłużej -> 15 min.
ALTER TABLE "Booking" DROP CONSTRAINT IF EXISTS "booking_no_overlap";
ALTER TABLE "Booking" ADD CONSTRAINT "booking_no_overlap" EXCLUDE USING gist (
  "simulatorId" WITH =,
  tsrange(
    "start",
    "end" + CASE
      WHEN "end" - "start" <= interval '15 minutes' THEN interval '5 minutes'
      WHEN "end" - "start" <= interval '60 minutes' THEN interval '10 minutes'
      ELSE interval '15 minutes'
    END,
    '[)'
  ) WITH &&
) WHERE ("status" IN ('PENDING', 'PAID', 'COMPLETED', 'NO_SHOW'));
