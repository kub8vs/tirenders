-- 11.12.2026: rezerwacje oznaczone jako „nie przyszedł”, choć przyjście było zaznaczone (wyścig z cronem).
UPDATE "Booking" SET "status" = CASE WHEN "end" < NOW() THEN 'COMPLETED' ELSE 'PAID' END
WHERE "status" = 'NO_SHOW' AND "checkedInAt" IS NOT NULL;
