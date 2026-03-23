import { onCall } from "firebase-functions/v2/https";
import * as logger from "firebase-functions/logger";
import OpenAI from "openai";

const openaiKey = process.env.OPENAI_API_KEY;
const openai = openaiKey ? new OpenAI({ apiKey: openaiKey }) : null;

export const coachAdvice = onCall(async (request) => {
  const prompt = String(request.data?.prompt ?? "");
  if (!prompt.trim()) {
    return { reply: "Tell me what habit challenge you are facing." };
  }

  if (!openai) {
    return { reply: "AI coach is not configured yet." };
  }

  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content:
          "You are a supportive behavior coach. Reply in concise actionable bullets with one immediate next step.",
      },
      { role: "user", content: prompt },
    ],
  });

  const reply = completion.choices[0]?.message?.content ?? "Keep your momentum with one small win now.";
  logger.info("coachAdvice invoked");
  return { reply };
});
