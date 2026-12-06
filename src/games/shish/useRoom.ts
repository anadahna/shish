"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Action, Clue, MyRole, Player, Room, Vote } from "./types";

export type RoomState = {
  room: Room;
  players: Player[];
  clues: Clue[];
  votes: Vote[];
  role: MyRole | null;
};

/**
 * Loads a room and keeps it live: any change in the database (someone joins,
 * gives a clue, votes…) triggers a refresh for everyone via Supabase Realtime.
 */
export function useRoom(code: string, userId: string) {
  const supabase = useMemo(() => createClient(), []);
  const [state, setState] = useState<RoomState | null>(null);
  const [missing, setMissing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const roomIdRef = useRef<string | null>(null);

  const refresh = useCallback(async () => {
    const { data: room } = await supabase.from("rooms").select("*").eq("code", code).maybeSingle<Room>();
    if (!room) {
      setState(null);
      setMissing(true);
      return;
    }
    roomIdRef.current = room.id;
    const [players, clues, votes, role] = await Promise.all([
      supabase.from("room_players").select("*").eq("room_id", room.id).order("joined_at"),
      supabase.from("clues").select("user_id, clue, round").eq("room_id", room.id).eq("round", room.round),
      supabase.from("votes").select("voter_id, target_id, round").eq("room_id", room.id).eq("round", room.round),
      supabase
        .from("round_roles")
        .select("is_impostor, secret_word")
        .eq("room_id", room.id)
        .eq("round", room.round)
        .eq("user_id", userId)
        .maybeSingle(),
    ]);
    setMissing(false);
    setState({
      room,
      players: (players.data ?? []) as Player[],
      clues: (clues.data ?? []) as Clue[],
      votes: (votes.data ?? []) as Vote[],
      role: (role.data as MyRole | null) ?? null,
    });
  }, [supabase, code, userId]);

  const act = useCallback(
    async (action: Action) => {
      setBusy(true);
      setError(null);
      try {
        const res = await fetch(`/api/rooms/${code}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(action),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) setError(json.error ?? "Something went wrong.");
        await refresh();
        return res.ok;
      } finally {
        setBusy(false);
      }
    },
    [code, refresh],
  );

  // Join on first load, then subscribe to live updates.
  useEffect(() => {
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const soon = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(refresh, 80);
    };

    (async () => {
      await act({ type: "join" });
      const id = roomIdRef.current;
      if (!id) return;
      channel = supabase
        .channel(`room:${id}`)
        .on("postgres_changes", { event: "*", schema: "public", table: "rooms", filter: `id=eq.${id}` }, soon)
        .on("postgres_changes", { event: "*", schema: "public", table: "room_players", filter: `room_id=eq.${id}` }, soon)
        .on("postgres_changes", { event: "*", schema: "public", table: "clues", filter: `room_id=eq.${id}` }, soon)
        .on("postgres_changes", { event: "*", schema: "public", table: "votes", filter: `room_id=eq.${id}` }, soon)
        .on("postgres_changes", { event: "*", schema: "public", table: "round_roles", filter: `room_id=eq.${id}` }, soon)
        .subscribe();
    })();

    // Safety net in case a realtime message is missed (e.g. phone went to sleep).
    const poll = setInterval(refresh, 5000);
    const onFocus = () => refresh();
    window.addEventListener("focus", onFocus);

    return () => {
      clearInterval(poll);
      window.removeEventListener("focus", onFocus);
      if (timer) clearTimeout(timer);
      if (channel) supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  return { state, missing, error, setError, busy, act };
}
