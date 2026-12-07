import { NextResponse } from "next/server";
import { availableMethods } from "@/lib/payments";

export const dynamic = "force-dynamic";

/** Metody płatności włączone w Tpay, żeby strona pokazywała tylko te, które działają. */
export async function GET() {
  return NextResponse.json({ methods: await availableMethods() }, { headers: { "Cache-Control": "public, s-maxage=300" } });
}
