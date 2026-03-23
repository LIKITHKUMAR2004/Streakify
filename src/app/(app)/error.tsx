"use client";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="p-6 space-y-3">
      <h2 className="text-xl font-semibold">Something went wrong</h2>
      <p className="text-sm text-zinc-400">{error.message}</p>
      <button onClick={() => reset()} className="px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500">
        Try again
      </button>
    </div>
  );
}
