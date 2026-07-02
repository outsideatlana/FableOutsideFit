import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api/route-helpers";
import { getEquipments } from "@/lib/api/exerciseDb";

export const GET = withAuth(async () => NextResponse.json({ items: await getEquipments() }));
