"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

const allowGuests = process.env.NEXT_PUBLIC_ALLOW_GUESTS === "true";

export function LoginButtons({ next = "/" }: { next?: string }) {
  const [guestName, setGuestName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const supabase = createClient();

  async function github() {
    setBusy(true);
    await supabase.auth.signInWithOAuth({
      provider: "github",
      options: { redirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
  }

  async function guest(e: React.FormEvent) {
    e.preventDefault();
    if (!guestName.trim()) return;
    setBusy(true);
    const { error } = await supabase.auth.signInAnonymously({
      options: { data: { user_name: guestName.trim().slice(0, 24) } },
    });
    if (error) {
      setError(error.message);
      setBusy(false);
      return;
    }
    location.href = next;
  }

  return (
    <div className="flex w-full max-w-xs flex-col gap-3">
      <button onClick={github} disabled={busy} className="btn-lime py-3 text-lg">
        <svg viewBox="0 0 16 16" className="h-5 w-5" fill="currentColor" aria-hidden>
          <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
        </svg>
        Log in with GitHub
      </button>

      {allowGuests && (
        <form onSubmit={guest} className="flex gap-2">
          <input
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            placeholder="or play as guest…"
            maxLength={24}
            className="min-w-0 flex-1 rounded-xl border border-line bg-panel px-3 py-2 outline-none focus:border-muted"
          />
          <button disabled={busy || !guestName.trim()} className="btn-ghost">Go</button>
        </form>
      )}
      {error && <p className="text-sm text-pop">{error}</p>}
    </div>
  );
}
