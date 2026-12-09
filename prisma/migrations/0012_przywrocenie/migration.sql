-- 9.12.2026: przycisk „Wyczyść testowe rezerwacje” odwołał też prawdziwe, opłacone rezerwacje klientów.
-- Przywracamy opłacone, przyszłe rezerwacje odwołane tym przyciskiem (poza testami i Grzegorzem Michalskim),
-- o ile termin nadal jest wolny. Każda przywrócona dostaje wpis w historii.
CREATE TEMP TABLE _clear AS
SELECT "createdAt" AS at FROM "AuditLog" WHERE "action" = 'Wyczyszczenie testowych rezerwacji';

CREATE TEMP TABLE _restore AS
SELECT b."id" FROM "Booking" b
WHERE b."status" = 'CANCELLED'
  AND b."refundAmount" = 0
  AND b."paidAt" IS NOT NULL
  AND b."start" > NOW()
  AND EXISTS (SELECT 1 FROM _clear c WHERE b."cancelledAt" BETWEEN c.at - interval '30 seconds' AND c.at + interval '5 seconds')
  AND NOT (b."name" ILIKE '%grzegorz%' AND b."name" ILIKE '%michalski%')
  AND b."email" NOT ILIKE '%@example.com'
  AND lower(b."email") NOT IN ('kub.mktg@gmail.com', 'tirenders@gmail.com', '2realsimracing@gmail.com')
  -- prawdziwi klienci: rezerwacje ze strony po starcie publicznej strony (9.12 ok. 18:58) albo telefoniczne z panelu
  AND (b."createdAt" >= '2026-12-09 17:55:00' OR b."source" = 'ADMIN')
  AND NOT EXISTS (
    SELECT 1 FROM "Booking" o
    WHERE o."simulatorId" = b."simulatorId" AND o."id" <> b."id"
      AND o."status" IN ('PENDING', 'PAID', 'COMPLETED', 'NO_SHOW')
      AND o."start" < b."end" + interval '15 minutes'
      AND o."end" + interval '15 minutes' > b."start"
  );

UPDATE "Booking" SET "status" = 'PAID', "cancelledAt" = NULL WHERE "id" IN (SELECT "id" FROM _restore);

INSERT INTO "AuditLog" ("id", "actor", "action", "bookingId", "details", "createdAt")
SELECT 'restore_' || "id", 'system', 'Przywrócona po czyszczeniu testów', "id", 'Rezerwacja klienta odwołana przyciskiem czyszczenia, przywrócona', NOW() FROM _restore;

DROP TABLE _restore;
DROP TABLE _clear;
