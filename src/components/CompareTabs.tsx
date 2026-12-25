import Link from "next/link";

/** Switches between comparing circuits and comparing sounds. */
export default function CompareTabs({ on }: { on: "schematics" | "sound" }) {
  return (
    <div className="flex gap-1 border-b border-stone-300">
      {([["schematics", "/compare", "Schematics"], ["sound", "/compare/sound", "Sound"]] as const).map(([id, href, label]) => (
        <Link
          key={id}
          href={href}
          aria-current={on === id ? "page" : undefined}
          className={`-mb-px border-b-2 px-4 py-2 text-sm font-semibold ${on === id ? "border-amber-600 text-stone-900" : "border-transparent text-stone-500 hover:text-stone-800"}`}
        >
          {label}
        </Link>
      ))}
    </div>
  );
}
