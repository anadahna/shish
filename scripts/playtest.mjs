// Automated playtest: 3 guest players play two full rounds against a running server,
// and we check the secret stays secret. Test users are deleted at the end.
//
//   npm run dev            (in one terminal)
//   npm run playtest       (in another)        — or: node scripts/playtest.mjs https://your-preview-url
//
// Needs .env.local (guest sign-ins must be enabled in Supabase).
import { readFileSync } from "node:fs";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";

const env = Object.fromEntries(
  readFileSync(new URL("../.env.local", import.meta.url), "utf8")
    .split("\n")
    .filter((l) => l.includes("=") && !l.startsWith("#"))
    .map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim().replace(/^"|"$/g, "")]),
);
const URL_ = env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const BASE = process.argv[2] ?? "http://localhost:3000";

let failures = 0;
const ok = (cond, msg) => {
  console.log(`${cond ? "  ✅" : "  ❌"} ${msg}`);
  if (!cond) failures++;
};

async function makePlayer(name) {
  const jar = new Map();
  const sb = createServerClient(URL_, KEY, {
    cookies: {
      getAll: () => [...jar].map(([n, value]) => ({ name: n, value })),
      setAll: (list) => list.forEach(({ name: n, value }) => (value ? jar.set(n, value) : jar.delete(n))),
    },
  });
  const { data, error } = await sb.auth.signInAnonymously({ options: { data: { user_name: name } } });
  if (error) throw new Error(`Guest sign-in failed: ${error.message}`);
  const db = createClient(URL_, KEY, {
    global: { headers: { Authorization: `Bearer ${data.session.access_token}` } },
    auth: { persistSession: false },
  });
  return { name, id: data.user.id, cookie: [...jar].map(([n, v]) => `${n}=${v}`).join("; "), db };
}

async function api(p, path, body) {
  const res = await fetch(BASE + path, {
    method: "POST",
    headers: { cookie: p.cookie, "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  return { ok: res.ok, ...json };
}
const act = (p, code, action) => api(p, `/api/rooms/${code}`, action);
const room = async (p, code) => (await p.db.from("rooms").select("*").eq("code", code).single()).data;
const role = async (p, r) =>
  (await p.db.from("round_roles").select("*").eq("room_id", r.id).eq("round", r.round)).data;

const players = [];
try {
  console.log(`Playtesting against ${BASE}\n`);
  for (const n of ["Alice", "Bob", "Cara"]) players.push(await makePlayer(`test-${n}`));
  const [A, B, C] = players;
  const byId = (id) => players.find((p) => p.id === id);

  console.log("Lobby");
  const created = await api(A, "/api/rooms");
  ok(created.code?.length === 4, `Alice created room ${created.code}`);
  const code = created.code;
  ok((await act(A, code, { type: "start" })).ok === false, "can't start with only 1 player");
  ok((await act(B, code, { type: "join" })).ok, "Bob joined");
  ok((await act(B, code, { type: "start" })).ok === false, "non-host can't start");
  ok((await act(C, code, { type: "join" })).ok, "Cara joined");

  for (const roundNo of [1, 2]) {
    console.log(`\nRound ${roundNo}`);
    ok((await act(A, code, { type: "start" })).ok, "host started the round");
    const r = await room(A, code);
    ok(r.phase === "clues" && r.topic_words?.length === 16, `topic "${r.topic_name}" dealt, 16 words`);

    const roles = {};
    for (const p of players) {
      const rows = await role(p, r);
      ok(rows.length === 1 && rows[0].user_id === p.id, `${p.name} can only see their own role`);
      roles[p.id] = rows[0];
    }
    const impostors = players.filter((p) => roles[p.id].is_impostor);
    ok(impostors.length === 1, `exactly one impostor (${impostors[0]?.name})`);
    const imp = impostors[0];
    const words = new Set(players.filter((p) => p !== imp).map((p) => roles[p.id].secret_word));
    ok(words.size === 1 && roles[imp.id].secret_word === null, "everyone else shares the word; impostor gets none");
    const secret = [...words][0];

    const [first, second] = r.turn_order.map(byId);
    ok((await act(second, code, { type: "clue", clue: "early" })).ok === false, "can't give a clue out of turn");
    for (const id of r.turn_order) {
      ok((await act(byId(id), code, { type: "clue", clue: `clue-${byId(id).name}` })).ok, `${byId(id).name} gave a clue`);
    }
    ok((await room(A, code)).phase === "voting", "all clues in → voting");
    void first;

    // Round 1: everyone votes the impostor. Round 2: everyone votes an innocent.
    const innocent = players.find((p) => p !== imp);
    const otherInnocent = players.find((p) => p !== imp && p !== innocent);
    for (const p of players) {
      const target = roundNo === 1 ? (p === imp ? innocent : imp) : p === innocent ? otherInnocent : innocent;
      ok((await act(p, code, { type: "vote", targetId: target.id })).ok, `${p.name} voted for ${target.name}`);
    }
    const after = await room(A, code);

    if (roundNo === 1) {
      ok(after.phase === "guess", "impostor caught → guessing");
      ok(!after.result?.secret_word, "secret word not leaked during the guess");
      ok((await act(innocent, code, { type: "guess", word: secret })).ok === false, "only the impostor can guess");
      const wrong = r.topic_words.find((w) => w !== secret);
      ok((await act(imp, code, { type: "guess", word: wrong })).ok, `${imp.name} guessed "${wrong}"`);
      const end = await room(A, code);
      ok(end.phase === "reveal" && end.result.winner === "group", "wrong guess → group wins");
    } else {
      ok(after.phase === "reveal" && after.result.winner === "impostor", "wrong person voted out → impostor wins");
    }
  }

  const { data: scores } = await A.db.from("room_players").select("username, score").order("score", { ascending: false });
  console.log("\nScores:", scores.map((s) => `${s.username} ${s.score}`).join(", "));
  ok(scores.reduce((t, s) => t + s.score, 0) === 6, "points add up (4 for round 1 + 2 for round 2)");

  console.log("\nLeaving");
  ok((await act(A, code, { type: "leave" })).ok, "host left");
  const r = await room(B, code);
  ok(r.host_id !== A.id, "host passed to someone else");
} catch (e) {
  failures++;
  console.error("\n💥", e.message);
} finally {
  if (env.SUPABASE_SECRET_KEY && !env.SUPABASE_SECRET_KEY.startsWith("PASTE")) {
    const admin = createClient(URL_, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
    for (const p of players) await admin.auth.admin.deleteUser(p.id);
    console.log("\n🧹 test users deleted");
  }
  console.log(failures ? `\n${failures} check(s) failed` : "\nAll checks passed 🎉");
  process.exit(failures ? 1 : 0);
}
