import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <main className="max-w-3xl text-center space-y-6">
        <h1 className="text-4xl md:text-5xl font-bold">Streakify</h1>
        <p className="text-zinc-300">
          AI-powered life optimization platform with smart habits, adaptive coaching, and deep analytics.
        </p>
        <div className="flex justify-center gap-3">
          <Link className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500" href="/login">
            Start Now
          </Link>
          <Link className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700" href="/dashboard">
            Dashboard
          </Link>
        </div>
      </main>
    </div>
  );
}
