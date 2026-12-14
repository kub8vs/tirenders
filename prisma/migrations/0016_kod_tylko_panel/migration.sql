-- Kod rabatowy działający tylko w panelu (kub 14.12)
ALTER TABLE "DiscountCode" ADD COLUMN "panelOnly" BOOLEAN NOT NULL DEFAULT false;
