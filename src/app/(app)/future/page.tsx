"use client";

import { useEffect, useMemo, useState } from "react";
import { buildDigitalTwinForecast, computeBurnoutRisk, computeLifeScore, suggestAdaptiveDifficulty } from "@/lib/future/intelligence";
import { useHabitStore } from "@/store/useHabitStore";

export default function FuturePage() {
  const { habits, fetchAll } = useHabitStore();
  const [voiceLog, setVoiceLog] = useState("");

  useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  const burnout = useMemo(() => computeBurnoutRisk(habits), [habits]);
  const lifeScore = useMemo(() => computeLifeScore(habits), [habits]);
  const twin = useMemo(() => buildDigitalTwinForecast(habits), [habits]);
  const adaptive = useMemo(() => suggestAdaptiveDifficulty(habits), [habits]);

  return (
    <div className="space-y-6">
      <section className="grid md:grid-cols-3 gap-3">
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
          <p className="text-sm text-zinc-400">Burnout Risk</p>
          <p className="text-2xl font-semibold">{burnout.risk}%</p>
          <p className="text-xs text-zinc-500 mt-1">{burnout.reason}</p>
        </div>
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
          <p className="text-sm text-zinc-400">Life Score</p>
          <p className="text-2xl font-semibold">{lifeScore}</p>
          <p className="text-xs text-zinc-500 mt-1">Composite of consistency + category balance</p>
        </div>
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
          <p className="text-sm text-zinc-400">Digital Twin Forecast</p>
          <p className="text-sm font-medium mt-1">{twin.forecast}</p>
        </div>
      </section>

      <section className="rounded-xl bg-zinc-900 border border-zinc-800 p-4 space-y-3">
        <h2 className="text-lg font-semibold">Adaptive Difficulty Engine</h2>
        {adaptive.length ? (
          adaptive.map((item) => (
            <div key={item.habitId} className="flex items-center justify-between text-sm border-b border-zinc-800 py-2">
              <span>
                {item.title} ({item.rate}%)
              </span>
              <span className="capitalize text-zinc-300">{item.action}</span>
            </div>
          ))
        ) : (
          <p className="text-sm text-zinc-500">Create habits to generate adaptive recommendations.</p>
        )}
      </section>

      <section className="rounded-xl bg-zinc-900 border border-zinc-800 p-4 space-y-3">
        <h2 className="text-lg font-semibold">Voice Habit Log (Prototype)</h2>
        <button
          onClick={() => {
            if (!("webkitSpeechRecognition" in window)) {
              setVoiceLog("Voice input not supported in this browser.");
              return;
            }
            type WebkitSpeechRecognitionLike = {
              lang: string;
              onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
              start: () => void;
            };
            const RecognitionCtor = (
              window as unknown as { webkitSpeechRecognition: new () => WebkitSpeechRecognitionLike }
            ).webkitSpeechRecognition;
            const recognition = new RecognitionCtor();
            recognition.lang = "en-US";
            recognition.onresult = (evt) => {
              const transcript = evt.results[0]?.[0]?.transcript ?? "";
              setVoiceLog(transcript);
            };
            recognition.start();
          }}
          className="px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500"
        >
          Start Voice Input
        </button>
        <p className="text-sm text-zinc-400">{voiceLog || "Say: completed workout and water habit"}</p>
      </section>
    </div>
  );
}
