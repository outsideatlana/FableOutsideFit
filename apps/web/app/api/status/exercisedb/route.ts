import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api/route-helpers";
import { getStatus } from "@/lib/api/exerciseDb";
import { legacyStatus } from "@/lib/api/exerciseDbLegacy";
import { hasRapidKey } from "@/lib/api/rapid";

export const GET = withAuth(async () => {
  const configured = hasRapidKey("exercisedb");
  if (!configured) {
    return NextResponse.json({ configured: false, v2: null, legacy: null });
  }
  const [v2, legacy] = await Promise.allSettled([getStatus(), legacyStatus()]);
  return NextResponse.json({
    configured: true,
    v2: v2.status === "fulfilled" ? v2.value : { error: true },
    legacy: legacy.status === "fulfilled" ? legacy.value : { error: true },
  });
});
