// Simple in-memory rate limiter. Good enough for a single-instance deployment
// (one Docker container / one VPS). If you scale to multiple instances behind
// a load balancer, replace this with a shared store like Redis (e.g. Upstash).
const buckets = new Map();

export function rateLimit(key, { windowMs = 60_000, max = 5 } = {}) {
  const now = Date.now();
  const existing = buckets.get(key) || [];
  const recent = existing.filter((timestamp) => now - timestamp < windowMs);
  recent.push(now);
  buckets.set(key, recent);
  return recent.length <= max;
}

export function getClientIp(request) {
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
}
