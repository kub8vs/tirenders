import { prisma } from "@/lib/db";
import { voucherPdf } from "@/lib/voucherPdf";

export const dynamic = "force-dynamic";

// PDF vouchera (link w potwierdzeniu i w panelu). Id jest nie do zgadnięcia; nieopłacony voucher nie ma PDF.
export async function GET(_: Request, { params }: { params: { id: string } }) {
  const v = await prisma.voucher.findUnique({ where: { id: params.id } });
  if (!v || v.status === "PENDING") return new Response("Nie znaleziono", { status: 404 });
  const pdf = await voucherPdf(v);
  return new Response(Buffer.from(pdf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="Voucher-2Real-${v.code}.pdf"`, "Cache-Control": "private, no-store" } });
}
