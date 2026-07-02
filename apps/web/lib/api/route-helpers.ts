import { NextResponse, type NextRequest } from "next/server";
import type { User } from "@supabase/supabase-js";
import { getRequestUser } from "@/lib/supabase/server";
import { RapidApiError } from "./rapid";

type Handler = (req: NextRequest, user: User, ctx: { params: Promise<Record<string, string>> }) => Promise<NextResponse>;

/**
 * Auth guard + uniform error handling for API routes. Accepts web cookie
 * sessions and iOS bearer tokens. RapidApiErrors become friendly 502s the UI
 * can render without breaking the page.
 */
export function withAuth(handler: Handler) {
  return async (req: NextRequest, ctx: { params: Promise<Record<string, string>> }) => {
    const user = await getRequestUser(req);
    if (!user) {
      return NextResponse.json({ error: "Not signed in.", friendly: true }, { status: 401 });
    }
    try {
      return await handler(req, user, ctx);
    } catch (e) {
      if (e instanceof RapidApiError) {
        return NextResponse.json(
          { error: e.message, friendly: e.friendly, service: e.service },
          { status: e.status === 429 ? 429 : 502 }
        );
      }
      console.error(`[api] ${req.nextUrl.pathname}:`, e);
      return NextResponse.json(
        { error: "Something went wrong on our side. Your saved data is unaffected.", friendly: true },
        { status: 500 }
      );
    }
  };
}

export function q(req: NextRequest, name: string): string | undefined {
  const v = req.nextUrl.searchParams.get(name);
  return v === null || v === "" ? undefined : v;
}

export function qNum(req: NextRequest, name: string): number | undefined {
  const v = q(req, name);
  if (v === undefined) return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}
