import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { Ratelimit } from '@upstash/ratelimit';
import { kv } from '@vercel/kv';

// Initialize the rate limiter: 5 requests per 1 minute per IP address
const ratelimit = new Ratelimit({
  redis: kv,
  limiter: Ratelimit.slidingWindow(5, '1 m'),
  analytics: true,
});

export async function middleware(request: NextRequest) {
  // Extract the user's IP address (fallback to localhost if in development)
  const ip = request.headers.get('x-forwarded-for') ?? (request as any).ip ?? '127.0.0.1';

  try {
    if (!process.env.KV_REST_API_URL || !process.env.KV_REST_API_TOKEN) {
      // Allow request but log warning
      return NextResponse.next();
    }
    // Check the rate limit for this IP
    const { success, limit, reset, remaining } = await ratelimit.limit(ip);

    // If they exceeded the limit, block the request
    if (!success) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Rate limit exceeded. Please wait a minute before trying again.' 
        },
        { 
          status: 429,
          headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, Authorization',
            'X-RateLimit-Limit': limit.toString(),
            'X-RateLimit-Remaining': remaining.toString(),
            'X-RateLimit-Reset': reset.toString(),
          }
        }
      );
    }

    // If they are within the limit, allow the request to continue
    return NextResponse.next();

  } catch (error) {
    console.error('Rate limiting error:', error);
    // If the Redis database fails for some reason, we allow the request through 
    // rather than breaking the whole app
    return NextResponse.next();
  }
}

// Only run this middleware on your expensive API routes!
export const config = {
  matcher: [
    '/api/analyze/:path*',
    '/api/learn/:path*'
  ],
};
