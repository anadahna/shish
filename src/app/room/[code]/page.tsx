import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import { RoomClient } from "@/games/shish/RoomClient";

export default function RoomPage(props: PageProps<"/room/[code]">) {
  return (
    <Suspense fallback={<p className="m-auto animate-pulse text-muted">Loading room…</p>}>
      <Room {...props} />
    </Suspense>
  );
}

async function Room({ params }: PageProps<"/room/[code]">) {
  const { code } = await params;
  const upper = code.toUpperCase();
  const user = await getUser();
  if (!user) redirect(`/?next=/room/${upper}`);
  return <RoomClient code={upper} userId={user.id} />;
}
