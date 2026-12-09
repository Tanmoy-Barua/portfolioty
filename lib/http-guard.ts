type Bucket = { count: number; reset: number };

const buckets = new Map<string, Bucket>();

export function clientIp(request: Request) {
  const vercel = request.headers.get("x-vercel-forwarded-for");
  if (vercel) return vercel.split(",")[0]?.trim() || "unknown";
  const real = request.headers.get("x-real-ip");
  if (real) return real.trim();
  return "local";
}

export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  if (buckets.size > 500) {
    for (const [name, bucket] of buckets) if (bucket.reset <= now) buckets.delete(name);
  }
  const bucket = buckets.get(key);
  if (!bucket || bucket.reset <= now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return { ok: true as const, retry: 0 };
  }
  bucket.count += 1;
  if (bucket.count > limit) return { ok: false as const, retry: Math.max(1, Math.ceil((bucket.reset - now) / 1000)) };
  return { ok: true as const, retry: 0 };
}

export function limited(request: Request, bucket: string, limit: number, windowMs: number) {
  return rateLimit(`${bucket}:${clientIp(request)}`, limit, windowMs);
}
