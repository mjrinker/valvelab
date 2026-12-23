import OfflineBar from "@/components/OfflineBar";
import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import AuthButton from "@/components/AuthButton";
import { THEME_SCRIPT, ThemeProvider, ThemeToggle } from "@/components/ThemeProvider";

export const metadata: Metadata = {
  title: { default: "ValveLab: build a classic tube amp", template: "%s · ValveLab" },
  description: "Interactive tube-amp schematics, step-by-step build guides, biasing help and parts sourcing.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#1c1917" };

const NAV = [
  { href: "/", label: "Catalog" },
  { href: "/editor", label: "New design" },
  { href: "/designs", label: "My designs" },
  { href: "/compare", label: "Compare" },
  { href: "/tools/bias", label: "Bias calculator" },
  { href: "/safety", label: "Safety" },
];

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col bg-stone-100 text-stone-900">
        <ThemeProvider>
        <AuthProvider>
        <header className="theme-fixed bg-stone-900 text-stone-100">
          <div className="mx-auto max-w-[1600px] px-4 py-3 flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link href="/" className="flex items-center gap-2 text-lg font-black tracking-tight">
              {/* eslint-disable-next-line @next/next/no-img-element -- tiny static logo */}
              <img src="/logo.png" alt="" width={32} height={32} className="h-8 w-8" />
              ValveLab
            </Link>
            <nav className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-stone-300">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className="hover:text-white">
                  {n.label}
                </Link>
              ))}
            </nav>
            <div className="ml-auto flex items-center gap-3">
              <Link href="/settings" className="text-sm text-stone-300 hover:text-white" title="Preferences">⚙ Preferences</Link>
              <ThemeToggle />
              <AuthButton />
            </div>
          </div>
        </header>
        <div className="theme-fixed bg-red-700 text-white text-xs sm:text-sm text-center px-4 py-1.5">
          ⚠ Tube amps contain voltages that can kill, even when unplugged.{" "}
          <Link href="/safety" className="underline font-semibold">Read the safety guide</Link> before you build.
        </div>
        <OfflineBar />
        <main className="flex-1 mx-auto w-full max-w-[1600px] px-4 py-6">{children}</main>
        <footer className="border-t border-stone-200 text-xs text-stone-500 px-4 py-6 text-center">
          Manufacturer and model names (Fender®, Marshall®, Vox®, Gibson® and others) are trademarks of their respective owners and are used only to
          identify the original circuits. ValveLab is not affiliated with or endorsed by any of them.
        </footer>
        </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
