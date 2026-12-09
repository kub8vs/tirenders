-- Jednorazowo (kub 9.12.2026): testowe rezerwacje Grzegorza Michalskiego odwołane bez zwrotu, terminy wracają do sprzedaży.
UPDATE "Booking"
SET "status" = 'CANCELLED', "cancelledAt" = NOW(), "refundAmount" = 0, "holdExpiresAt" = NULL
WHERE "name" ILIKE '%grzegorz%' AND "name" ILIKE '%michalski%'
  AND "status" IN ('PENDING', 'PAID', 'COMPLETED', 'NO_SHOW');
