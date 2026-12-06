import Link from "next/link";

export function Logo({ size = "md" }: { size?: "md" | "xl" }) {
  return (
    <Link
      href="/"
      className={`font-display font-extrabold tracking-tight ${size === "xl" ? "text-7xl sm:text-8xl" : "text-2xl"}`}
    >
      SHI<span className="text-pop">SH</span>
      <span className="text-lime">.</span>
    </Link>
  );
}
