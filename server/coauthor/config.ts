/* Server-only configuration for the Lesson Studio co-author. Read from environment variables in one place.
   Nothing here is ever sent to the browser except `available` and a plain reason. The API key stays in this process. */

export type ProviderName = "simulated" | "openrouter";

export interface CoauthorConfig {
  provider: ProviderName;
  openrouter: {
    apiKey: string;
    model: string;
    /** OpenRouter's chat completions endpoint. */
    url: string;
    temperature: number;
    maxTokens: number;
    timeoutMs: number;
  };
  /** Plan requests per client address per minute. */
  ratePerMinute: number;
  /** Plans being generated at once, across all clients. */
  maxConcurrent: number;
  /** Use the first X-Forwarded-For address as the client (only behind your own reverse proxy). */
  trustProxy: boolean;
}

export type Env = Record<string, string | undefined>;

const num = (v: string | undefined, dflt: number, lo: number, hi: number) => {
  const n = Number(v);
  return v !== undefined && v.trim() !== "" && Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : dflt;
};

export const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

export function configFrom(env: Env): CoauthorConfig {
  return {
    provider: env.COAUTHOR_PROVIDER?.trim().toLowerCase() === "openrouter" ? "openrouter" : "simulated",
    openrouter: {
      apiKey: env.OPENROUTER_API_KEY?.trim() ?? "",
      model: env.OPENROUTER_MODEL?.trim() ?? "",
      url: OPENROUTER_URL,
      temperature: num(env.OPENROUTER_TEMPERATURE, 0.4, 0, 2),
      maxTokens: Math.round(num(env.OPENROUTER_MAX_TOKENS, 8000, 1000, 32000)),
      timeoutMs: Math.round(num(env.OPENROUTER_TIMEOUT_MS, 90_000, 5_000, 300_000)),
    },
    ratePerMinute: Math.round(num(env.COAUTHOR_RATE_LIMIT_PER_MINUTE, 6, 1, 60)),
    maxConcurrent: Math.round(num(env.COAUTHOR_MAX_CONCURRENT, 3, 1, 20)),
    trustProxy: env.COAUTHOR_TRUST_PROXY === "1" || env.COAUTHOR_TRUST_PROXY === "true",
  };
}

/** Whether real planning can run, and if not, a reason a person can act on (never the key itself). */
export function planAvailability(c: CoauthorConfig): { available: boolean; reason?: string } {
  if (c.provider !== "openrouter") return { available: false, reason: "The server is set to simulated suggestions (COAUTHOR_PROVIDER)." };
  if (!c.openrouter.apiKey) return { available: false, reason: "No OpenRouter API key is configured on the server." };
  if (!c.openrouter.model) return { available: false, reason: "No model is configured on the server (OPENROUTER_MODEL)." };
  return { available: true };
}
