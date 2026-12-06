"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function HomeActions() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create() {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/rooms", { method: "POST" });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error);
      setBusy(false);
      return;
    }
    router.push(`/room/${json.code}`);
  }

  function join(e: React.FormEvent) {
    e.preventDefault();
    const c = code.trim().toUpperCase();
    if (c.length === 4) router.push(`/room/${c}`);
  }

  return (
    <div className="flex flex-col gap-3">
      <button onClick={create} disabled={busy} className="btn-pop py-3 text-lg">
        {busy ? "Creating…" : "Create a room"}
      </button>
      <form onSubmit={join} className="flex gap-2">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/[^a-z]/gi, "").toUpperCase())}
          placeholder="ROOM CODE"
          maxLength={4}
          className="min-w-0 flex-1 rounded-xl border border-line bg-ink px-3 py-2.5 text-center font-display text-xl tracking-[0.3em] outline-none focus:border-muted"
        />
        <button disabled={code.length !== 4} className="btn-ghost">Join</button>
      </form>
      {error && <p className="text-sm text-pop">{error}</p>}
    </div>
  );
}
