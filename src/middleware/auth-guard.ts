import { NextRequest } from 'next/server';
import { verifyToken, extractBearerToken, type JwtPayload } from '@/lib/auth';
import { validateApiKey } from '@/lib/api-keys';
import { checkRateLimit } from '@/lib/rate-limit';
import { errorResponse } from '@/lib/api-response';

export async function authenticateRequest(
  request: NextRequest
): Promise<{ user: JwtPayload | null; apiKey: { id: number; name: string; permissions: unknown } | null; error: ReturnType<typeof errorResponse> | null }> {
  // Check rate limit
  const clientIp = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown';
  const rateLimitResult = checkRateLimit(clientIp);

  if (!rateLimitResult.allowed) {
    return {
      user: null,
      apiKey: null,
      error: errorResponse('Too many requests. Please try again later.', 429),
    };
  }

  // Try session token first
  const cookieToken = request.cookies.get('pos-token')?.value;
  if (cookieToken) {
    const user = verifyToken(cookieToken);
    if (user) {
      return { user, apiKey: null, error: null };
    }
  }

  // Try Bearer token
  const authHeader = request.headers.get('authorization');
  const bearerToken = extractBearerToken(authHeader);
  if (bearerToken) {
    const user = verifyToken(bearerToken);
    if (user) {
      return { user, apiKey: null, error: null };
    }
  }

  // Try API key
  const apiKeyHeader = request.headers.get('x-api-key');
  if (apiKeyHeader) {
    const result = await validateApiKey(apiKeyHeader);
    if (result.valid && result.keyRecord) {
      return { user: null, apiKey: result.keyRecord, error: null };
    }
  }

  return {
    user: null,
    apiKey: null,
    error: errorResponse('Authentication required', 401),
  };
}

export function requireRole(user: JwtPayload | null, roles: string[]): ReturnType<typeof errorResponse> | null {
  if (!user) {
    return errorResponse('User authentication required for this action', 401);
  }

  if (!roles.includes(user.role)) {
    return errorResponse('Insufficient permissions', 403);
  }

  return null;
}
