import Anthropic from "@anthropic-ai/sdk";
import { config } from "dotenv";
import path from "path";

// Force-load .env.local with override to bypass shell env conflicts
config({ path: path.resolve(process.cwd(), ".env.local"), override: true });

const DEFAULT_MODEL = "claude-sonnet-4-20250514";
const DEFAULT_MAX_TOKENS = 8192;

// Lazy-init: create client on first use so env vars are guaranteed loaded
let _client: Anthropic | null = null;
function getClient(): Anthropic {
  if (!_client) {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new Error(
        "ANTHROPIC_API_KEY is not set. Add it to .env.local"
      );
    }
    _client = new Anthropic({ apiKey });
  }
  return _client;
}

export async function callClaude(opts: {
  systemPrompt: string;
  userPrompt: string;
  model?: string;
  maxTokens?: number;
  temperature?: number;
}): Promise<string> {
  const {
    systemPrompt,
    userPrompt,
    model = DEFAULT_MODEL,
    maxTokens = DEFAULT_MAX_TOKENS,
    temperature = 0.3,
  } = opts;

  const maxRetries = 5;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      console.log(`[Claude] Calling ${model} (max_tokens=${maxTokens})...`);

      const message = await getClient().messages.create({
        model,
        max_tokens: maxTokens,
        temperature,
        system: systemPrompt,
        messages: [{ role: "user", content: userPrompt }],
      });

      const block = message.content[0];
      const text = block.type === "text" ? block.text : "";
      console.log(
        `[Claude] Done. stop_reason=${message.stop_reason}, input=${message.usage.input_tokens}, output=${message.usage.output_tokens}`
      );
      return text;
    } catch (err: unknown) {
      if (
        err &&
        typeof err === "object" &&
        "status" in err &&
        (err as { status: number }).status === 429
      ) {
        if (attempt < maxRetries - 1) {
          const waitTime = 60 * Math.pow(2, attempt);
          console.log(
            `[Claude] Rate limited, waiting ${waitTime}s before retry ${attempt + 2}/${maxRetries}...`
          );
          await new Promise((r) => setTimeout(r, waitTime * 1000));
          continue;
        }
      }
      throw err;
    }
  }

  throw new Error("Max retries exceeded");
}

export async function callClaudeJSON<T = Record<string, unknown>>(opts: {
  systemPrompt: string;
  userPrompt: string;
  model?: string;
  maxTokens?: number;
  temperature?: number;
}): Promise<T> {
  const response = await callClaude({
    ...opts,
    temperature: opts.temperature ?? 0.2,
  });

  const jsonStr = extractJsonString(response);

  try {
    return JSON.parse(jsonStr) as T;
  } catch (firstError) {
    console.log(`[Claude] JSON parse failed, attempting repair...`);
    try {
      const result = repairJson(jsonStr);
      console.log(`[Claude] JSON repair successful`);
      return result as T;
    } catch {
      throw new Error(
        `Failed to parse JSON response: ${firstError}. Preview: ${response.substring(0, 500)}`
      );
    }
  }
}

function extractJsonString(response: string): string {
  const text = response.trim();

  // Try ```json ... ``` blocks
  const match = text.match(/```(?:json)?\s*\n?([\s\S]*?)```/);
  if (match) return match[1].trim();

  // Try first { ... } block
  const firstBrace = text.indexOf("{");
  if (firstBrace >= 0) return text.substring(firstBrace);

  return text;
}

function repairJson(jsonStr: string): Record<string, unknown> {
  let s = jsonStr.trimEnd();

  // Remove trailing commas before } or ]
  s = s.replace(/,\s*([}\]])/g, "$1");

  // Try as-is
  try {
    return JSON.parse(s);
  } catch {
    // continue to repair
  }

  // Fix unmatched quotes
  if ((s.match(/"/g) || []).length % 2 !== 0) {
    s = s.trimEnd() + '"';
  }

  // Remove trailing comma
  s = s.trimEnd().replace(/,$/, "");

  // Close unmatched brackets/braces
  const openBrackets = (s.match(/\[/g) || []).length - (s.match(/]/g) || []).length;
  const openBraces = (s.match(/{/g) || []).length - (s.match(/}/g) || []).length;
  s += "]".repeat(Math.max(0, openBrackets));
  s += "}".repeat(Math.max(0, openBraces));

  s = s.replace(/,\s*([}\]])/g, "$1");

  try {
    return JSON.parse(s);
  } catch {
    // continue to binary search
  }

  // Binary search for valid JSON prefix
  for (let endPos = s.length; endPos > 0; endPos--) {
    let candidate = s.substring(0, endPos).trimEnd().replace(/,$/, "");
    if ((candidate.match(/"/g) || []).length % 2 !== 0) candidate += '"';
    const ob = (candidate.match(/\[/g) || []).length - (candidate.match(/]/g) || []).length;
    const oc = (candidate.match(/{/g) || []).length - (candidate.match(/}/g) || []).length;
    candidate += "]".repeat(Math.max(0, ob));
    candidate += "}".repeat(Math.max(0, oc));
    candidate = candidate.replace(/,\s*([}\]])/g, "$1");
    try {
      return JSON.parse(candidate);
    } catch {
      continue;
    }
  }

  throw new Error(`Could not repair JSON. First 500 chars: ${jsonStr.substring(0, 500)}`);
}
