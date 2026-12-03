import { NextResponse } from "next/server";
import { getPublicPromotionEnabled } from "@/lib/promotion-settings";

export async function GET() {
  const enabled = await getPublicPromotionEnabled();
  return NextResponse.json(
    { enabled },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}
