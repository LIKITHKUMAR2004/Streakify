"use client";

import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900 p-6 space-y-4">
        <h1 className="text-2xl font-semibold">Streakify</h1>
        <p className="text-sm text-zinc-400">Build consistency. One day at a time.</p>
        <button
          onClick={() => router.push("/dashboard")}
          className="w-full px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500"
        >
          Open Dashboard
        </button>
      </div>
    </div>
  );
}
