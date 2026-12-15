-- Paragon / faktura w Fakturowni za sprzedany voucher (kub 15.12)
ALTER TABLE "Voucher" ADD COLUMN "invoiceBuyer" JSONB;
ALTER TABLE "Voucher" ADD COLUMN "invoiceId" TEXT;
ALTER TABLE "Voucher" ADD COLUMN "invoiceNumber" TEXT;
ALTER TABLE "Voucher" ADD COLUMN "invoiceToken" TEXT;
ALTER TABLE "Voucher" ADD COLUMN "invoiceError" TEXT;
