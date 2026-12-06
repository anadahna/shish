export function HowToPlay({ compact = false }: { compact?: boolean }) {
  const steps = [
    ["Get your card", "Everyone sees a topic and 16 words. All but one of you also learn the secret word. The odd one out is the impostor, and they have to bluff."],
    ["Give a clue", "Going in turn, each player gives ONE word related to the secret word. Too obvious and the impostor catches on. Too vague and you look suspicious."],
    ["Vote", "Point at whoever you think is the impostor. A tie means the impostor slips away."],
    ["Last chance", "If the impostor gets caught, they can still win by guessing the secret word from the grid."],
  ];
  return (
    <section className={compact ? "" : "card"}>
      {!compact && <h2 className="mb-4 font-display text-xl font-extrabold">How to play</h2>}
      <ol className="grid gap-4 sm:grid-cols-2">
        {steps.map(([title, body], i) => (
          <li key={title} className="flex gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-lime font-bold text-ink">
              {i + 1}
            </span>
            <div>
              <p className="font-semibold">{title}</p>
              <p className="text-sm text-muted">{body}</p>
            </div>
          </li>
        ))}
      </ol>
      {!compact && (
        <p className="mt-4 text-sm text-muted">
          <b className="text-white">Points:</b> catch the impostor and they guess wrong, and everyone else gets +2.
          Impostor escapes the vote: +2 to them. Impostor caught but guesses the word: +1 to them.
        </p>
      )}
    </section>
  );
}
