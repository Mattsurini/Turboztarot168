import { ReadingSchema, SYSTEM_PROMPT, userPrompt, type AiReading, type PromptInput } from "./prompts.ts";

/**
 * Provider adapter: any OpenAI-compatible chat endpoint. Swapping provider is an
 * env change (AI_BASE_URL / AI_MODEL), not a code change. Server-only — the key
 * never reaches the client.
 */
type Provider = {
  url: string;
  key: string;
  model: string;
};

function provider(): Provider | null {
  const key = process.env.AI_API_KEY || "";
  if (!key) return null;
  const base = (process.env.AI_BASE_URL || "https://api.deepseek.com/v1").replace(/\/$/, "");
  return { url: `${base}/chat/completions`, key, model: process.env.AI_MODEL || "deepseek-chat" };
}

export function aiConfigured(): boolean {
  return provider() !== null;
}

/** Pull the first JSON object out of a reply that may be fenced or padded. */
export function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = (fenced ? fenced[1] : text).trim();
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("no json object in reply");
  return JSON.parse(body.slice(start, end + 1));
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Two attempts, then null. Callers fall back to the DB reading on null —
 * a failed AI call must never cost the visitor their reading.
 */
export async function readWithAi(input: PromptInput): Promise<AiReading | null> {
  const p = provider();
  if (!p) return null;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(p.url, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${p.key}` },
        body: JSON.stringify({
          model: p.model,
          temperature: 0.8,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: userPrompt(input) },
          ],
        }),
        signal: AbortSignal.timeout(40_000),
      });
      if (!res.ok) throw new Error(`ai ${res.status}`);
      const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      const text = json.choices?.[0]?.message?.content ?? "";
      const parsed = ReadingSchema.safeParse(extractJson(text));
      if (parsed.success) return parsed.data;
      throw new Error("schema mismatch");
    } catch (e) {
      if (attempt === 0) await sleep(600);
      else console.warn("[ai] falling back to DB reading:", (e as Error).message);
    }
  }
  return null;
}
