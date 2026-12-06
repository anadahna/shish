// Shared types for SHISH (used by both the server and the browser).

export type Phase = "lobby" | "clues" | "voting" | "guess" | "reveal";

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 12;

export type Room = {
  id: string;
  code: string;
  game: string;
  host_id: string;
  phase: Phase;
  round: number;
  topic_name: string | null;
  topic_words: string[] | null;
  turn_order: string[];
  result: RoundResult | null;
};

export type RoundResult = {
  tally: Record<string, number>;
  accused_id: string | null; // who the group voted for (null = tie)
  impostor_id: string;
  caught: boolean;
  // only present once the round is fully revealed:
  secret_word?: string;
  guess?: string | null;
  guess_correct?: boolean | null;
  winner?: "group" | "impostor";
};

export type Player = {
  room_id: string;
  user_id: string;
  username: string;
  avatar_url: string | null;
  score: number;
  joined_at: string;
};

export type MyRole = { is_impostor: boolean; secret_word: string | null };
export type Clue = { user_id: string; clue: string; round: number };
export type Vote = { voter_id: string; target_id: string; round: number };

export type Action =
  | { type: "join" }
  | { type: "leave" }
  | { type: "kick"; userId: string }
  | { type: "start" }
  | { type: "clue"; clue: string }
  | { type: "to_voting" }
  | { type: "vote"; targetId: string }
  | { type: "end_voting" }
  | { type: "guess"; word: string }
  | { type: "abort" };
