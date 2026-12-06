import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createRoom, GameError } from "@/games/shish/server";

// POST /api/rooms → create a new room, returns { code }
export async function POST() {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Please log in." }, { status: 401 });
  try {
    const code = await createRoom(createAdminClient(), user);
    return NextResponse.json({ code });
  } catch (e) {
    const message = e instanceof GameError ? e.message : "Something went wrong.";
    if (!(e instanceof GameError)) console.error(e);
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
