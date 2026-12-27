import { isIP } from "node:net";
import { scrubMessage } from "@/lib/sentry/scrub";

/** Extract literals before validation, so a prefix, port, bracket or zone does
 * not become part of the address passed to node:net. IPv6 spans are bounded by
 * its maximum textual length (including an embedded IPv4 tail). No IP regex
 * decides validity: isIP does. Colons in ordinary times are not valid IPs. */
function containsIpLiteral(text: string): boolean {
  for (const candidate of text.match(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g) ?? []) {
    if (isIP(candidate) === 4) return true;
  }
  // '%' terminates the address before a zone; brackets/punctuation terminate
  // tokens. A prefix may leave a leading colon or a hexadecimal word.
  for (const raw of text.match(/[a-f\d:.]+/gi) ?? []) {
    const token = raw.replace(/\.+$/, "");
    if (!token.includes(":")) continue;
    for (let start = 0; start < token.length; start++) {
      if (start > 0 && token[start - 1] !== ":") continue;
      for (let end = Math.min(token.length, start + 45); end > start + 1; end--) {
        if (end < token.length && token[end] !== ":") continue;
        if (isIP(token.slice(start, end)) === 6) return true;
      }
    }
  }
  return false;
}

/** Known-pattern minimization only. Not a detector of arbitrary names or all PII.
 * Refuse a sensitive question rather than silently change its meaning. Dates,
 * counts and ordinary prose remain valid input; quantitative output is governed
 * separately by analytics-contract. */
export function protectAnalyticsText(text: string): string | null {
  const normalized = text.normalize("NFC").trim();
  if (
    !normalized ||
    /[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(normalized)
  )
    return null;
  if (
    scrubMessage(normalized) !== normalized ||
    containsIpLiteral(normalized) ||
    /https?:\/\/|www\.|\bBearer\s+\S+|\b(?:sk-|AIza)[\w-]+|\b(?:api[_-]?key|password|secret|token)\s*[:=]\s*\S+/iu.test(
      normalized,
    ) ||
    /```|<\/?(?:script|iframe)\b/iu.test(normalized) ||
    /^\s*[\[{][\s\S]*[\]}]\s*$/u.test(normalized)
  )
    return null;
  return normalized;
}

export function minimizeAnalyticsLabel(text: string): {
  label: string;
  label_status: "catalog" | "omitted";
} {
  const safe = protectAnalyticsText(text);
  return safe && safe.length <= 160
    ? { label: safe, label_status: "catalog" }
    : { label: "Nome omitido; use a referência técnica da página", label_status: "omitted" };
}
