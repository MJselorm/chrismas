import { NextRequest, NextResponse } from "next/server";
import { buildDashboardData } from "@/lib/queries";
import { attachSessionCookie, getOrCreateGuest } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { guest, isNewSession, newSessionToken } = await getOrCreateGuest(req);
  const dashboard = await buildDashboardData(guest);

  const res = NextResponse.json(dashboard);
  if (isNewSession && newSessionToken) {
    attachSessionCookie(req, res, newSessionToken);
  }
  return res;
}
