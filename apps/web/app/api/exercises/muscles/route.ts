import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api/route-helpers";
import { getMuscles } from "@/lib/api/exerciseDb";

export const GET = withAuth(async () => NextResponse.json({ items: await getMuscles() }));
