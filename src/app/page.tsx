import { Suspense } from "react";
import { getUser } from "@/lib/supabase/server";
import { displayName } from "@/games/shish/server";
import { Logo } from "@/components/Logo";
import { LoginButtons } from "@/components/LoginButtons";
import { HomeActions } from "@/components/HomeActions";
import { HowToPlay } from "@/games/shish/HowToPlay";

export default function Home(props: PageProps<"/">) {
  return (
    <Suspense fallback={<main className="flex flex-1 items-center justify-center"><Logo size="xl" /></main>}>
      <HomeContent {...props} />
    </Suspense>
  );
}

async function HomeContent({ searchParams }: PageProps<"/">) {
  const user = await getUser();
  const { next, error } = await searchParams;
  const nextPath = typeof next === "string" && next.startsWith("/") ? next : "/";

  if (!user) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-8 px-6 py-16 text-center">
        <Logo size="xl" />
        <p className="max-w-sm text-lg text-muted">
          Game night, no box required. Log in, share a room code, and find out which of your friends is bluffing.
        </p>
        {error && <p className="text-pop">Login didn&apos;t work — try again?</p>}
        <LoginButtons next={nextPath} />
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-5 py-8">
      <header className="flex items-center justify-between">
        <Logo />
        <div className="flex items-center gap-3 text-sm text-muted">
          {user.user_metadata?.avatar_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={user.user_metadata.avatar_url} alt="" className="h-8 w-8 rounded-full" />
          )}
          <span>{displayName(user)}</span>
          <form action="/auth/signout" method="post">
            <button className="underline-offset-4 hover:text-white hover:underline">Log out</button>
          </form>
        </div>
      </header>

      <section className="card grid gap-6 sm:grid-cols-[1fr_260px]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-lime">Game #1</p>
          <h1 className="mt-1 font-display text-4xl font-extrabold">SHISH <span className="text-lg font-semibold text-muted">the secret-word game</span></h1>
          <p className="mt-2 text-muted">
            Everyone gets the secret word — except one impostor. Give a one-word clue, then vote out the faker.
            3–12 players. Works in the same room or over a call.
          </p>
        </div>
        <HomeActions />
      </section>

      <HowToPlay />

      <p className="text-center text-sm text-muted">More games coming — whoever builds them. 🛠️</p>
    </main>
  );
}
