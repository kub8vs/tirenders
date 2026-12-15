import { z } from "zod";
import { BOOKING, VOUCHER } from "@/config/site";

export const VoucherBody = z.object({
  kind: z.enum(["SIM", "AMOUNT"]),
  simulatorId: z.string().max(40).optional().nullable(),
  durationMin: z.number().int().refine((d) => BOOKING.durations.includes(d as never)).optional().nullable(),
  amount: z.number().min(VOUCHER.minAmount).max(VOUCHER.maxAmount).optional().nullable(),
  delivery: z.enum(["PDF", "PRINT"]).default("PDF"),
  recipient: z.string().trim().min(2).max(40),
  message: z.string().trim().max(VOUCHER.messageMax).optional().nullable(),
  buyerName: z.string().trim().min(3).max(80),
  buyerEmail: z.string().trim().email().max(160),
  buyerPhone: z.union([z.string().trim().regex(/^[+\d][\d\s-]{8,18}$/), z.literal("")]).optional().nullable(),
  invoice: z.unknown().optional().nullable(),
  discountCode: z.string().trim().max(40).optional().nullable(),
  terms: z.literal(true),
});
