import "server-only";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { TOPICS } from "./topics";
import {
  MAX_PLAYERS,
  MIN_PLAYERS,
  type Action,
  type Player,
  type Room,
  type RoundResult,
} from "./types";

/**
 * SHISH game rules, run on the server.
 *
 * Every action re-reads the room from the database, checks it's allowed, and
 * writes the new state. Phase changes are "guarded" (only applied if the room is
 * still in the phase we expect) so two people clicking at once can't break it.
 */

export class GameError extends Error {}

const CODE_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // no I/O to avoid confusion

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

export function displayName(user: User): string {
  const m = user.user_metadata ?? {};
  return (m.user_name || m.preferred_username || m.name || m.full_name || "player").toString().slice(0, 24);
}

export async function createRoom(db: SupabaseClient, user: User): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = Array.from({ length: 4 }, () => pick([...CODE_LETTERS])).join("");
    const { data, error } = await db
      .from("rooms")
      .insert({ code, host_id: user.id })
      .select()
      .single();
    if (error?.code === "23505") continue; // code already taken, try another
    if (error) throw error;
    await addPlayer(db, data.id, user);
    return code;
  }
  throw new GameError("Couldn't create a room, try again.");
}

async function addPlayer(db: SupabaseClient, roomId: string, user: User) {
  const { error } = await db.from("room_players").upsert(
    {
      room_id: roomId,
      user_id: user.id,
      username: displayName(user),
      avatar_url: user.user_metadata?.avatar_url ?? null,
    },
    { onConflict: "room_id,user_id", ignoreDuplicates: true },
  );
  if (error) throw error;
}

async function loadRoom(db: SupabaseClient, code: string) {
  const { data: room } = await db.from("rooms").select("*").eq("code", code.toUpperCase()).single<Room>();
  if (!room) throw new GameError("Room not found.");
  const { data: players } = await db
    .from("room_players")
    .select("*")
    .eq("room_id", room.id)
    .order("joined_at");
  return { room, players: (players ?? []) as Player[] };
}

/** Update the room only if it's still in the phase/round we expect. Returns true if it happened. */
async function transition(db: SupabaseClient, room: Room, patch: Partial<Room>) {
  const { data, error } = await db
    .from("rooms")
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq("id", room.id)
    .eq("phase", room.phase)
    .eq("round", room.round)
    .select("id");
  if (error) throw error;
  return (data?.length ?? 0) > 0;
}

async function addScore(db: SupabaseClient, roomId: string, players: Player[], userIds: string[], points: number) {
  for (const id of userIds) {
    const p = players.find((x) => x.user_id === id);
    if (!p) continue;
    await db.from("room_players").update({ score: p.score + points }).eq("room_id", roomId).eq("user_id", id);
  }
}

async function getImpostor(db: SupabaseClient, room: Room) {
  const { data } = await db
    .from("round_roles")
    .select("user_id")
    .eq("room_id", room.id)
    .eq("round", room.round)
    .eq("is_impostor", true)
    .single();
  return data?.user_id as string;
}

async function getSecretWord(db: SupabaseClient, room: Room) {
  const { data } = await db
    .from("round_roles")
    .select("secret_word")
    .eq("room_id", room.id)
    .eq("round", room.round)
    .eq("is_impostor", false)
    .limit(1)
    .single();
  return data?.secret_word as string;
}

// ─── Main entry point ───────────────────────────────────────────────────────
export async function handleAction(db: SupabaseClient, user: User, code: string, action: Action) {
  const { room, players } = await loadRoom(db, code);
  const me = players.find((p) => p.user_id === user.id);
  const isHost = room.host_id === user.id;
  const inRound = room.turn_order.includes(user.id);

  if (action.type === "join") {
    if (me) return;
    if (players.length >= MAX_PLAYERS) throw new GameError("Room is full.");
    await addPlayer(db, room.id, user);
    return;
  }

  if (!me) throw new GameError("You're not in this room.");

  switch (action.type) {
    case "leave":
      return removePlayer(db, room, players, user.id);

    case "kick":
      if (!isHost) throw new GameError("Only the host can remove players.");
      return removePlayer(db, room, players, action.userId);

    case "start": {
      if (!isHost) throw new GameError("Only the host can start.");
      if (room.phase !== "lobby" && room.phase !== "reveal") throw new GameError("A round is already running.");
      if (players.length < MIN_PLAYERS) throw new GameError(`You need at least ${MIN_PLAYERS} players.`);

      const topic = pick(TOPICS);
      const secret = pick(topic.words);
      const order = shuffle(players.map((p) => p.user_id));
      const impostor = pick(order);
      const nextRound = room.round + 1;

      const { error } = await db.from("round_roles").insert(
        order.map((id) => ({
          room_id: room.id,
          round: nextRound,
          user_id: id,
          is_impostor: id === impostor,
          secret_word: id === impostor ? null : secret,
        })),
      );
      if (error) throw error;

      await transition(db, room, {
        phase: "clues",
        round: nextRound,
        topic_name: topic.name,
        topic_words: topic.words,
        turn_order: order,
        result: null,
      });
      return;
    }

    case "clue": {
      if (room.phase !== "clues") throw new GameError("It's not clue time.");
      if (!inRound) throw new GameError("You're watching this round.");
      const clue = action.clue.trim().slice(0, 40);
      if (!clue) throw new GameError("Type a clue first.");
      const { data: given } = await db
        .from("clues")
        .select("user_id")
        .eq("room_id", room.id)
        .eq("round", room.round);
      const done = new Set((given ?? []).map((c) => c.user_id));
      const whoseTurn = room.turn_order.find((id) => !done.has(id));
      if (whoseTurn !== user.id) throw new GameError(done.has(user.id) ? "You already gave a clue." : "Wait for your turn!");
      const { error } = await db
        .from("clues")
        .insert({ room_id: room.id, round: room.round, user_id: user.id, clue });
      if (error?.code === "23505") throw new GameError("You already gave a clue.");
      if (error) throw error;

      const { count } = await db
        .from("clues")
        .select("*", { count: "exact", head: true })
        .eq("room_id", room.id)
        .eq("round", room.round);
      if ((count ?? 0) >= room.turn_order.length) await transition(db, room, { phase: "voting" });
      return;
    }

    case "to_voting":
      if (!isHost) throw new GameError("Only the host can do that.");
      if (room.phase !== "clues") throw new GameError("Not in clue phase.");
      await transition(db, room, { phase: "voting" });
      return;

    case "vote": {
      if (room.phase !== "voting") throw new GameError("It's not voting time.");
      if (!inRound) throw new GameError("You're watching this round.");
      if (action.targetId === user.id) throw new GameError("You can't vote for yourself!");
      if (!room.turn_order.includes(action.targetId)) throw new GameError("That player isn't in this round.");
      const { error } = await db.from("votes").upsert(
        { room_id: room.id, round: room.round, voter_id: user.id, target_id: action.targetId },
        { onConflict: "room_id,round,voter_id" },
      );
      if (error) throw error;

      const { count } = await db
        .from("votes")
        .select("*", { count: "exact", head: true })
        .eq("room_id", room.id)
        .eq("round", room.round);
      if ((count ?? 0) >= room.turn_order.length) await resolveVotes(db, room, players);
      return;
    }

    case "end_voting":
      if (!isHost) throw new GameError("Only the host can do that.");
      if (room.phase !== "voting") throw new GameError("Not in voting phase.");
      await resolveVotes(db, room, players);
      return;

    case "guess": {
      if (room.phase !== "guess" || !room.result) throw new GameError("It's not guessing time.");
      if (room.result.impostor_id !== user.id) throw new GameError("Only the impostor guesses!");
      if (!room.topic_words?.includes(action.word)) throw new GameError("Pick a word from the grid.");
      const secret = await getSecretWord(db, room);
      const correct = action.word === secret;
      const result: RoundResult = {
        ...room.result,
        secret_word: secret,
        guess: action.word,
        guess_correct: correct,
        winner: correct ? "impostor" : "group",
      };
      if (await transition(db, room, { phase: "reveal", result })) {
        if (correct) await addScore(db, room.id, players, [user.id], 1);
        else await addScore(db, room.id, players, room.turn_order.filter((id) => id !== user.id), 2);
      }
      return;
    }

    case "abort":
      if (!isHost) throw new GameError("Only the host can do that.");
      await transition(db, room, { phase: "lobby", turn_order: [], result: null });
      return;
  }
}

async function resolveVotes(db: SupabaseClient, room: Room, players: Player[]) {
  const { data: votes } = await db
    .from("votes")
    .select("target_id")
    .eq("room_id", room.id)
    .eq("round", room.round);

  const tally: Record<string, number> = {};
  for (const v of votes ?? []) tally[v.target_id] = (tally[v.target_id] ?? 0) + 1;
  const max = Math.max(0, ...Object.values(tally));
  const leaders = Object.keys(tally).filter((id) => tally[id] === max);
  const accused = max > 0 && leaders.length === 1 ? leaders[0] : null; // a tie means nobody is accused

  const impostor = await getImpostor(db, room);

  if (accused === impostor) {
    // Caught! …but the impostor gets one last chance to guess the word.
    await transition(db, room, {
      phase: "guess",
      result: { tally, accused_id: accused, impostor_id: impostor, caught: true },
    });
    return;
  }

  // Wrong person (or a tie) — the impostor escapes.
  const secret = await getSecretWord(db, room);
  const ok = await transition(db, room, {
    phase: "reveal",
    result: {
      tally,
      accused_id: accused,
      impostor_id: impostor,
      caught: false,
      secret_word: secret,
      guess: null,
      guess_correct: null,
      winner: "impostor",
    },
  });
  if (ok) await addScore(db, room.id, players, [impostor], 2);
}

async function removePlayer(db: SupabaseClient, room: Room, players: Player[], userId: string) {
  await db.from("room_players").delete().eq("room_id", room.id).eq("user_id", userId);
  const remaining = players.filter((p) => p.user_id !== userId);

  if (remaining.length === 0) {
    await db.from("rooms").delete().eq("id", room.id);
    return;
  }

  const patch: Partial<Room> = {};
  if (room.host_id === userId) patch.host_id = remaining[0].user_id; // hand over host

  const midRound = room.phase !== "lobby" && room.phase !== "reveal";
  if (midRound && room.turn_order.includes(userId)) {
    const impostor = await getImpostor(db, room);
    const order = room.turn_order.filter((id) => id !== userId);
    if (userId === impostor || order.length < MIN_PLAYERS) {
      // can't keep playing this round
      Object.assign(patch, { phase: "lobby", turn_order: [], result: null });
    } else {
      patch.turn_order = order;
    }
  }

  if (Object.keys(patch).length) {
    await db.from("rooms").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", room.id);
  }
}
