import { hmacSha256Base64Url } from "./crypto.js";

export function extractClientIp(request: Request): string {
  const vercelIp = request.headers.get("x-vercel-forwarded-for");
  if (vercelIp) {
    const first = vercelIp.split(",")[0]?.trim();
    if (first) {
      return first;
    }
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) {
    return realIp;
  }
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) {
      return first;
    }
  }
  return "127.0.0.1";
}

function expandIpv6(address: string): string[] | null {
  const zoneIndex = address.indexOf("%");
  const clean = zoneIndex >= 0 ? address.slice(0, zoneIndex) : address;
  const parts = clean.split("::");
  if (parts.length > 2) {
    return null;
  }
  const left = parts[0] ? parts[0].split(":").filter(Boolean) : [];
  const right = parts[1] ? parts[1].split(":").filter(Boolean) : [];
  if (parts.length === 1) {
    if (left.length !== 8) {
      return null;
    }
    return left.map((g) => g.toLowerCase().padStart(4, "0"));
  }
  const missing = 8 - (left.length + right.length);
  if (missing < 0) {
    return null;
  }
  const middle = Array.from({ length: missing }, () => "0000");
  return [...left, ...middle, ...right].map((g) => g.toLowerCase().padStart(4, "0"));
}

export function normalizeIp(rawIp: string): string {
  let ip = rawIp.trim().toLowerCase();
  if (!ip) {
    return "127.0.0.1";
  }
  if (ip.startsWith("[") && ip.includes("]")) {
    const end = ip.indexOf("]");
    ip = ip.slice(1, end);
  }
  if (ip.startsWith("::ffff:")) {
    const v4 = ip.slice(7);
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(v4)) {
      return v4;
    }
  }
  const v4WithPort = /^(\d{1,3}(?:\.\d{1,3}){3}):\d+$/.exec(ip);
  if (v4WithPort) {
    return v4WithPort[1];
  }
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)) {
    return ip;
  }
  if (ip.includes(":")) {
    const groups = expandIpv6(ip);
    if (groups && groups.length === 8) {
      return `${groups.slice(0, 4).join(":")}::/64`;
    }
  }
  return ip;
}

export async function computeIpHmac(request: Request, secret: string): Promise<string> {
  const normalized = normalizeIp(extractClientIp(request));
  return hmacSha256Base64Url(normalized, secret);
}
