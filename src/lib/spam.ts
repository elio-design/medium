/**
 * Lightweight spam heuristics used as a first line of defence on writes.
 * Production launch should add a real provider (e.g. Akismet / Turnstile)
 * plus the moderation queue backed by the Report model.
 */
export function spamCheck(text: string): { ok: boolean; reason?: string } {
  const links = text.match(/https?:\/\/\S+/gi)?.length ?? 0;
  if (links > 5) return { ok: false, reason: "Too many links." };
  const repeated = /(.)\1{19,}/.test(text);
  if (repeated) return { ok: false, reason: "Repeated characters." };
  const caps = text.replace(/[^A-Za-z]/g, "");
  if (caps.length > 80 && caps === caps.toUpperCase()) {
    return { ok: false, reason: "Excessive capitalisation." };
  }
  return { ok: true };
}
