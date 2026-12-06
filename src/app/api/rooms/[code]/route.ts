import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { GameError, handleAction } from "@/games/shish/server";
import type { Action } from "@/games/shish/types";

// POST /api/rooms/ABCD  body: { type: "start" | "clue" | "vote" | ... }
export async function POST(request: Request, ctx: RouteContext<"/api/rooms/[code]">) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Please log in." }, { status: 401 });

  const { code } = await ctx.params;
  let action: Action;
  try {
    action = await request.json();
  } catch {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }

  try {
    await handleAction(createAdminClient(), user, code, action);
    return NextResponse.json({ ok: true });
  } catch (e) {
    const message = e instanceof GameError ? e.message : "Something went wrong.";
    if (!(e instanceof GameError)) console.error(e);
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
