-- kod rabatowy: czy sumuje się z promocją / rabatem grupowym (kub 11.12)
ALTER TABLE "DiscountCode" ADD COLUMN "stacks" BOOLEAN NOT NULL DEFAULT true;
