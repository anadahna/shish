"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/Logo";
import { HowToPlay } from "./HowToPlay";
import { useRoom, type RoomState } from "./useRoom";
import { MIN_PLAYERS, type Action, type Player } from "./types";

type Ctx = RoomState & {
  me: string;
  isHost: boolean;
  inRound: boolean;
  busy: boolean;
  act: (a: Action) => Promise<boolean>;
  name: (id: string | null | undefined) => string;
};

export function RoomClient({ code, userId }: { code: string; userId: string }) {
  const { state, missing, error, setError, busy, act } = useRoom(code, userId);
  const router = useRouter();

  if (missing) {
    return (
      <Shell code={code}>
        <div className="card text-center">
          <p className="font-display text-2xl font-extrabold">Room {code} isn&apos;t available</p>
          <p className="mt-2 text-muted">{error ?? "It may have ended, or you were removed."}</p>
          <div className="mt-5 flex justify-center gap-3">
            <button onClick={() => location.reload()} className="btn-ghost">Try again</button>
            <Link href="/" className="btn-pop">Home</Link>
          </div>
        </div>
      </Shell>
    );
  }

  if (!state) {
    return (
      <Shell code={code}>
        <p className="animate-pulse text-center text-muted">Joining room…</p>
      </Shell>
    );
  }

  const { room, players } = state;
  const ctx: Ctx = {
    ...state,
    me: userId,
    isHost: room.host_id === userId,
    inRound: room.turn_order.includes(userId),
    busy,
    act,
    name: (id) => players.find((p) => p.user_id === id)?.username ?? "someone who left",
  };

  return (
    <Shell code={code} onLeave={() => act({ type: "leave" }).then(() => router.push("/"))}>
      {error && (
        <button
          onClick={() => setError(null)}
          className="w-full rounded-xl border border-pop/50 bg-pop/10 px-4 py-2 text-left text-sm text-pop"
        >
          {error} <span className="float-right opacity-60">✕</span>
        </button>
      )}
      <div className="grid gap-5 lg:grid-cols-[1fr_280px]">
        <div className="flex flex-col gap-5">
          {room.phase === "lobby" && <Lobby {...ctx} />}
          {room.phase !== "lobby" && !ctx.inRound && (
            <div className="card text-center text-muted">
              You joined mid-round, so you&apos;re watching this one. You&apos;ll be dealt in next round. 👀
            </div>
          )}
          {room.phase === "clues" && <CluesPhase {...ctx} />}
          {room.phase === "voting" && <VotingPhase {...ctx} />}
          {room.phase === "guess" && <GuessPhase {...ctx} />}
          {room.phase === "reveal" && <RevealPhase {...ctx} />}
        </div>
        <PlayerList {...ctx} />
      </div>
    </Shell>
  );
}

// ─── Layout ─────────────────────────────────────────────────────────────────
function Shell({ code, onLeave, children }: { code: string; onLeave?: () => void; children: React.ReactNode }) {
  const [copied, setCopied] = useState(false);
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-5 px-4 py-5">
      <header className="flex items-center justify-between gap-3">
        <Logo />
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              navigator.clipboard.writeText(location.href);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
            className="rounded-xl border border-line bg-panel px-3 py-1.5 text-left"
            title="Copy invite link"
          >
            <span className="block text-[10px] uppercase tracking-widest text-muted">
              {copied ? "Link copied!" : "Room · tap to copy"}
            </span>
            <span className="font-display text-xl font-extrabold tracking-[0.25em]">{code}</span>
          </button>
          {onLeave && (
            <button onClick={onLeave} className="btn-ghost px-3 text-sm">
              Leave
            </button>
          )}
        </div>
      </header>
      {children}
    </main>
  );
}

function Avatar({ p }: { p?: Player }) {
  const cls = "h-8 w-8 shrink-0 rounded-full";
  if (p?.avatar_url)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={p.avatar_url} alt="" className={cls} />;
  return (
    <span className={`${cls} flex items-center justify-center bg-line font-bold uppercase text-muted`}>
      {p?.username?.[0] ?? "?"}
    </span>
  );
}

function PlayerList({ players, room, me, isHost, act, clues, votes }: Ctx) {
  const sorted = [...players].sort((a, b) => b.score - a.score);
  return (
    <aside className="card h-fit">
      <h2 className="mb-3 flex items-baseline justify-between font-display text-lg font-extrabold">
        Players <span className="text-sm font-normal text-muted">{players.length}</span>
      </h2>
      <ul className="flex flex-col gap-2">
        {sorted.map((p) => {
          const status =
            room.phase === "clues" && clues.some((c) => c.user_id === p.user_id)
              ? "✍️"
              : room.phase === "voting" && votes.some((v) => v.voter_id === p.user_id)
                ? "✅"
                : "";
          return (
            <li key={p.user_id} className="group flex items-center gap-2.5">
              <Avatar p={p} />
              <span className="min-w-0 flex-1 truncate">
                {p.username}
                {p.user_id === me && <span className="text-muted"> (you)</span>}
                {p.user_id === room.host_id && <span title="Host"> 👑</span>}
                {status && <span className="ml-1">{status}</span>}
              </span>
              <span className="font-display font-extrabold text-lime">{p.score}</span>
              {isHost && p.user_id !== me && (
                <button
                  onClick={() => act({ type: "kick", userId: p.user_id })}
                  className="hidden text-xs text-muted hover:text-pop group-hover:inline"
                  title="Remove player"
                >
                  ✕
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {isHost && room.phase !== "lobby" && room.phase !== "reveal" && (
        <button onClick={() => act({ type: "abort" })} className="mt-4 w-full text-xs text-muted hover:text-pop">
          End round &amp; back to lobby
        </button>
      )}
    </aside>
  );
}

// ─── Lobby ──────────────────────────────────────────────────────────────────
function Lobby({ players, isHost, act, busy, name, room }: Ctx) {
  const enough = players.length >= MIN_PLAYERS;
  return (
    <>
      <div className="card text-center">
        <p className="font-display text-3xl font-extrabold">Waiting for friends…</p>
        <p className="mt-2 text-muted">
          Share the room code <b className="tracking-widest text-white">{room.code}</b> or tap it up top to copy the link.
        </p>
        <div className="mt-5">
          {isHost ? (
            <button onClick={() => act({ type: "start" })} disabled={!enough || busy} className="btn-pop px-8 py-3 text-lg">
              {enough ? "Start round" : `Need ${MIN_PLAYERS - players.length} more player${MIN_PLAYERS - players.length > 1 ? "s" : ""}`}
            </button>
          ) : (
            <p className="text-muted">
              {name(room.host_id)} 👑 will start the game {enough ? "when everyone's in" : `once ${MIN_PLAYERS}+ players join`}.
            </p>
          )}
        </div>
      </div>
      <HowToPlay />
    </>
  );
}

// ─── Secret card + word grid ────────────────────────────────────────────────
function SecretCard({ role, room }: Ctx) {
  const [shown, setShown] = useState(false);
  if (!role) return null;
  return (
    <button
      onClick={() => setShown((s) => !s)}
      className={`card w-full text-center transition ${shown ? (role.is_impostor ? "border-pop bg-pop/15" : "border-lime bg-lime/10") : ""}`}
    >
      {!shown ? (
        <>
          <p className="font-display text-2xl font-extrabold">🤫 Tap to peek at your card</p>
          <p className="mt-1 text-sm text-muted">Keep your screen hidden from the people next to you</p>
        </>
      ) : role.is_impostor ? (
        <>
          <p className="font-display text-4xl font-extrabold text-pop">You&apos;re the impostor</p>
          <p className="mt-1 text-muted">
            You don&apos;t know the word. Listen to the clues, blend in, and don&apos;t get caught. (tap to hide)
          </p>
        </>
      ) : (
        <>
          <p className="text-sm uppercase tracking-widest text-muted">The secret word is</p>
          <p className="font-display text-5xl font-extrabold text-lime">{role.secret_word}</p>
          <p className="mt-1 text-sm text-muted">Topic: {room.topic_name} · tap to hide</p>
        </>
      )}
    </button>
  );
}

function WordGrid({
  words,
  highlight,
  onPick,
  disabled,
}: {
  words: string[];
  highlight?: string | null;
  onPick?: (w: string) => void;
  disabled?: boolean;
}) {
  return (
    <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
      {words.map((w, i) => {
        const label = `${"ABCD"[i % 4]}${Math.floor(i / 4) + 1}`;
        const hot = highlight === w;
        return (
          <button
            key={w}
            disabled={!onPick || disabled}
            onClick={() => onPick?.(w)}
            className={`relative flex min-h-16 items-center justify-center rounded-xl border px-1 py-3 text-center text-xs font-semibold leading-tight sm:text-sm ${
              hot ? "border-lime bg-lime text-ink" : "border-line bg-ink"
            } ${onPick && !disabled ? "cursor-pointer hover:border-pop hover:bg-pop/20" : "cursor-default"}`}
          >
            <span className="absolute left-1.5 top-1 text-[9px] font-normal opacity-50">{label}</span>
            {w}
          </button>
        );
      })}
    </div>
  );
}

function TopicBoard(ctx: Ctx & { highlight?: string | null }) {
  return (
    <div className="card">
      <p className="mb-3 text-xs uppercase tracking-widest text-muted">
        Round {ctx.room.round} · Topic
      </p>
      <h2 className="mb-4 font-display text-3xl font-extrabold">{ctx.room.topic_name}</h2>
      <WordGrid words={ctx.room.topic_words ?? []} highlight={ctx.highlight} />
    </div>
  );
}

// ─── Clues ──────────────────────────────────────────────────────────────────
function CluesPhase(ctx: Ctx) {
  const { room, clues, me, act, busy, name, isHost, inRound } = ctx;
  const [text, setText] = useState("");
  const done = new Set(clues.map((c) => c.user_id));
  const whoseTurn = room.turn_order.find((id) => !done.has(id));
  const myTurn = inRound && whoseTurn === me;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (await act({ type: "clue", clue: text })) setText("");
  }

  return (
    <>
      <SecretCard {...ctx} />
      <TopicBoard {...ctx} />
      <div className="card">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-display text-xl font-extrabold">Clues</h3>
          {isHost && (
            <button onClick={() => act({ type: "to_voting" })} disabled={busy} className="btn-ghost px-3 py-1.5 text-sm">
              Skip to voting →
            </button>
          )}
        </div>
        <ol className="flex flex-col gap-2">
          {room.turn_order.map((id, i) => {
            const c = clues.find((x) => x.user_id === id);
            const current = id === whoseTurn;
            return (
              <li
                key={id}
                className={`flex items-center gap-3 rounded-xl px-3 py-2 ${current ? "bg-pop/15 ring-1 ring-pop" : "bg-ink"}`}
              >
                <span className="w-5 text-sm text-muted">{i + 1}</span>
                <span className="flex-1 truncate">
                  {name(id)}
                  {id === me && <span className="text-muted"> (you)</span>}
                </span>
                <span className={c ? "font-display text-lg font-extrabold" : "text-sm text-muted"}>
                  {c ? c.clue : current ? "thinking…" : "—"}
                </span>
              </li>
            );
          })}
        </ol>
        {myTurn && (
          <form onSubmit={submit} className="mt-4 flex gap-2">
            <input
              autoFocus
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={40}
              placeholder="Your one-word clue"
              className="min-w-0 flex-1 rounded-xl border border-pop bg-ink px-3 py-2.5 outline-none"
            />
            <button disabled={busy || !text.trim()} className="btn-pop">Send</button>
          </form>
        )}
        {inRound && !myTurn && !done.has(me) && (
          <p className="mt-3 text-center text-sm text-muted">Waiting for {name(whoseTurn)}…</p>
        )}
        <p className="mt-3 text-center text-xs text-muted">
          Playing in person? Say your clues out loud and the host can skip to voting.
        </p>
      </div>
    </>
  );
}

// ─── Voting ─────────────────────────────────────────────────────────────────
function VotingPhase(ctx: Ctx) {
  const { room, votes, me, act, busy, name, isHost, inRound, clues, players } = ctx;
  const myVote = votes.find((v) => v.voter_id === me)?.target_id;
  return (
    <>
      <SecretCard {...ctx} />
      <div className="card">
        <h2 className="font-display text-3xl font-extrabold">Who&apos;s the impostor?</h2>
        <p className="mt-1 text-muted">
          {votes.length}/{room.turn_order.length} voted · you can change your vote until everyone&apos;s in
        </p>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {room.turn_order.map((id) => {
            const clue = clues.find((c) => c.user_id === id)?.clue;
            const mine = myVote === id;
            return (
              <button
                key={id}
                disabled={!inRound || id === me || busy}
                onClick={() => act({ type: "vote", targetId: id })}
                className={`flex items-center gap-3 rounded-xl border px-3 py-3 text-left transition ${
                  mine ? "border-pop bg-pop/20" : "border-line bg-ink hover:border-muted"
                } disabled:cursor-default disabled:hover:border-line`}
              >
                <Avatar p={players.find((p) => p.user_id === id)} />
                <span className="flex-1">
                  <span className="block font-semibold">
                    {name(id)}
                    {id === me && <span className="text-muted"> (you)</span>}
                  </span>
                  {clue && <span className="text-sm text-muted">said “{clue}”</span>}
                </span>
                {mine && <span className="text-pop">🎯</span>}
              </button>
            );
          })}
        </div>
        {isHost && (
          <button
            onClick={() => act({ type: "end_voting" })}
            disabled={busy || votes.length === 0}
            className="btn-ghost mt-4 w-full text-sm"
          >
            Close voting now ({votes.length} vote{votes.length === 1 ? "" : "s"})
          </button>
        )}
      </div>
      <TopicBoard {...ctx} />
    </>
  );
}

// ─── Impostor's last-chance guess ───────────────────────────────────────────
function GuessPhase(ctx: Ctx) {
  const { room, me, act, busy, name } = ctx;
  const impostor = room.result?.impostor_id;
  const iAmImpostor = impostor === me;
  return (
    <div className="card text-center">
      <p className="text-sm uppercase tracking-widest text-muted">Caught!</p>
      <h2 className="font-display text-4xl font-extrabold">
        <span className="text-pop">{name(impostor)}</span> was the impostor
      </h2>
      <p className="mt-2 text-muted">
        {iAmImpostor
          ? "Last chance: tap the word you think is the secret word. Get it right and you still win!"
          : `…but if they can guess the secret word, they still win. ${name(impostor)} is choosing…`}
      </p>
      <div className="mt-5 text-left">
        <WordGrid
          words={room.topic_words ?? []}
          onPick={iAmImpostor ? (w) => act({ type: "guess", word: w }) : undefined}
          disabled={busy}
        />
      </div>
    </div>
  );
}

// ─── Reveal ─────────────────────────────────────────────────────────────────
function RevealPhase(ctx: Ctx) {
  const { room, isHost, act, busy, name, me } = ctx;
  const r = room.result;
  if (!r) return null;
  const impostorWon = r.winner === "impostor";
  const iWasImpostor = r.impostor_id === me;
  const iWon = iWasImpostor ? impostorWon : !impostorWon;
  const tally = Object.entries(r.tally).sort((a, b) => b[1] - a[1]);

  let story: string;
  if (!r.caught) {
    story = r.accused_id
      ? `The group voted for ${name(r.accused_id)}, but they were innocent!`
      : "The vote was a tie, so nobody got caught!";
  } else {
    story = r.guess_correct
      ? `${name(r.impostor_id)} got caught but guessed “${r.guess}” correctly!`
      : `${name(r.impostor_id)} got caught and guessed “${r.guess}”. Wrong!`;
  }

  return (
    <>
      <div className={`card text-center ${impostorWon ? "border-pop" : "border-lime"}`}>
        <p className="text-5xl">{iWon ? "🎉" : "😵"}</p>
        <h2 className={`mt-2 font-display text-4xl font-extrabold ${impostorWon ? "text-pop" : "text-lime"}`}>
          {impostorWon ? "The impostor wins!" : "The group wins!"}
        </h2>
        <p className="mt-2 text-lg">{story}</p>
        <p className="mt-3 text-muted">
          The impostor was <b className="text-white">{name(r.impostor_id)}</b> · the word was{" "}
          <b className="text-lime">{r.secret_word}</b>
        </p>
        {tally.length > 0 && (
          <div className="mx-auto mt-5 flex max-w-sm flex-col gap-1.5 text-left text-sm">
            {tally.map(([id, n]) => (
              <div key={id} className="flex items-center gap-2">
                <span className="w-28 truncate">{name(id)}</span>
                <span className="h-2 rounded-full bg-pop" style={{ width: `${n * 28}px` }} />
                <span className="text-muted">{n}</span>
              </div>
            ))}
          </div>
        )}
        {isHost ? (
          <div className="mt-6 flex justify-center gap-3">
            <button onClick={() => act({ type: "start" })} disabled={busy} className="btn-pop px-8 py-3 text-lg">
              Next round
            </button>
          </div>
        ) : (
          <p className="mt-6 text-sm text-muted">Waiting for {name(room.host_id)} 👑 to start the next round…</p>
        )}
      </div>
      <TopicBoard {...ctx} highlight={r.secret_word} />
    </>
  );
}
