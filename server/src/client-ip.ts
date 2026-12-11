/** Turn a client address into a stable rate-limit key. */
export function normalizeIp(raw: string): string {
  const ip = (raw.trim().toLowerCase().split("%")[0] ?? "").trim();
  if (!ip) return "unknown";

  const mapped = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/.exec(ip);
  if (mapped) return mapped[1] ?? ip;

  if (!ip.includes(":")) return ip;

  const groups = splitIpv6(ip);
  if (!groups) return ip;

  const prefix = groups
    .slice(0, 4)
    .map((group) => group.replace(/^0+(?=.)/, ""))
    .join(":");
  return `${prefix}::/64`;
}

function splitIpv6(value: string): string[] | null {
  const at = value.indexOf("::");
  if (at < 0) {
    const groups = value.split(":");
    return groups.length === 8 ? groups : null;
  }
  if (value.indexOf("::", at + 1) >= 0) return null;

  const head = value.slice(0, at);
  const tail = value.slice(at + 2);
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const fill = 8 - left.length - right.length;
  if (fill < 1) return null;

  return [...left, ...Array<string>(fill).fill("0"), ...right];
}

/**
 * Resolve the rate-limit key for one request.
 *
 * With `trustProxy`, use the last `x-forwarded-for` entry: a single trusted
 * proxy that appends to the header puts the real client there. Without it,
 * use the socket address.
 */
export function resolveClientIp(
  forwardedFor: string | null,
  socketIp: string | null | undefined,
  trustProxy: boolean,
): string {
  if (trustProxy && forwardedFor) {
    const hops = forwardedFor
      .split(",")
      .map((hop) => hop.trim())
      .filter(Boolean);
    const last = hops.at(-1);
    if (last) return normalizeIp(last);
  }
  return normalizeIp(socketIp ?? "unknown");
}
