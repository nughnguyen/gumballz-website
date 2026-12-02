import { createHmac } from 'node:crypto';
import { serverSupabase } from '@/app/utils/supabaseServer';

export type AppLicenseRateLimitResult = { allowed: boolean; retryAfter: number; unavailable?: boolean };

export async function checkAppLicenseRateLimit(
  request: Request,
  scope: string,
  limit: number,
  windowSeconds: number,
): Promise<AppLicenseRateLimitResult> {
  const secret = process.env.RATE_LIMIT_HMAC_SECRET;
  if (!secret) return { allowed: false, retryAfter: windowSeconds, unavailable: true };
  const ip = request.headers.get('x-real-ip')
    || request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
    || '';
  if (!ip) return { allowed: false, retryAfter: windowSeconds, unavailable: true };

  const bucketKey = createHmac('sha256', secret).update(`${scope}:${ip}`).digest('hex');
  const windowMs = windowSeconds * 1000;
  const windowStart = new Date(Math.floor(Date.now() / windowMs) * windowMs).toISOString();
  const { data, error } = await serverSupabase.rpc('consume_api_rate_limit', {
    p_bucket_key: bucketKey,
    p_window_start: windowStart,
    p_limit: limit,
  });
  if (error || typeof data !== 'boolean') return { allowed: false, retryAfter: windowSeconds, unavailable: true };
  return { allowed: data, retryAfter: data ? 0 : windowSeconds };
}
