import { NextResponse } from "next/server";
import OpenAI from "openai";

const apiKey = process.env.OPENAI_API_KEY;
const client = apiKey ? new OpenAI({ apiKey }) : null;

function localFallbackReply(userPrompt: string, coachContext: unknown) {
  const ctx = (coachContext ?? {}) as {
    weakestDay?: string;
    habits?: Array<{ title: string; completionRate14d: number; suggestedDifficulty: string }>;
  };
  const weakestDay = ctx.weakestDay ?? "weekends";
  const topHabit = ctx.habits?.[0];
  const focus =
    topHabit && topHabit.completionRate14d < 60
      ? `Focus on "${topHabit.title}" with a smaller target for 7 days.`
      : "Pick one hardest habit and shrink it to a 5-minute starter version.";

  return [
    `Pattern detected: your weakest consistency appears on ${weakestDay}.`,
    focus,
    "Set one fixed reminder 30 minutes before your weak-time window.",
    `Prompt response to "${userPrompt}": choose one action you can complete in under 2 minutes right now.`,
  ].join("\n");
}

export async function POST(request: Request) {
  try {
    const { messages, coachContext } = (await request.json()) as {
      messages: Array<{ role: "user" | "assistant"; content: string }>;
      coachContext?: unknown;
    };

    if (!client) {
      const lastUser = [...messages].reverse().find((m) => m.role === "user")?.content ?? "Help me improve.";
      return NextResponse.json({ reply: localFallbackReply(lastUser, coachContext), mode: "local-fallback" });
    }

    const completion = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content:
            "You are an elite habit coach. Analyze context, detect behavior patterns, and provide 3-5 concise actionable bullets. Include one adaptive difficulty suggestion and one nudge recommendation.",
        },
        {
          role: "user",
          content: `User behavior context JSON:\n${JSON.stringify(coachContext ?? {}, null, 2)}`,
        },
        ...messages,
      ],
      temperature: 0.6,
    });

    const reply = completion.choices[0]?.message?.content ?? "Keep going. Consistency beats intensity.";
    return NextResponse.json({ reply, mode: "openai" });
  } catch {
    const fallback = localFallbackReply("Help me improve consistency this week.", undefined);
    return NextResponse.json(
      { reply: fallback, mode: "local-fallback" },
      { status: 200 }
    );
  }
}
