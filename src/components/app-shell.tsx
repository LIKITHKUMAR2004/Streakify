"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/calendar", label: "Calendar" },
  { href: "/analytics", label: "Analytics" },
  { href: "/coach", label: "AI Coach" },
  { href: "/social", label: "Social" },
  { href: "/life", label: "Life" },
  { href: "/notifications", label: "Notify" },
  { href: "/sync", label: "Sync" },
  { href: "/integrations", label: "Integrate" },
  { href: "/future", label: "Future" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [themePreset, setThemePreset] = useState(() => {
    if (typeof window === "undefined") return "dark";
    return window.localStorage.getItem("theme_preset") || "dark";
  });

  useEffect(() => {
    window.localStorage.setItem("theme_preset", themePreset);
    document.documentElement.setAttribute("data-theme", themePreset);
  }, [themePreset]);

  return (
    <div className="min-h-screen">
      <header className="border-b border-zinc-800 bg-zinc-900/70 backdrop-blur sticky top-0 z-20">
        <div className="mx-auto max-w-6xl px-4 py-3 flex items-center justify-between">
          <h1 className="font-semibold text-lg">Streakify</h1>
          <nav className="flex gap-2">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "px-3 py-2 rounded-lg text-sm",
                  pathname === item.href ? "bg-zinc-700" : "hover:bg-zinc-800"
                )}
              >
                {item.label}
              </Link>
            ))}
            <select
              value={themePreset}
              onChange={(e) => setThemePreset(e.target.value)}
              className="px-2 py-1 rounded-lg text-sm bg-zinc-800 border border-zinc-700"
            >
              <option value="dark">Dark</option>
              <option value="ocean">Ocean</option>
              <option value="sunset">Sunset</option>
            </select>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}
