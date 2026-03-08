import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Public paths that don't require auth
  const publicPaths = ['/login', '/api/auth/login', '/api/webhooks/incoming'];
  const isPublicPath = publicPaths.some((p) => pathname.startsWith(p));

  // API paths that use API key auth instead of session
  const apiKeyPaths = ['/api/products', '/api/categories', '/api/orders', '/api/sales'];
  const isApiPath = apiKeyPaths.some((p) => pathname.startsWith(p));

  // Static and Next.js internal paths
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/favicon') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  if (isPublicPath) {
    return NextResponse.next();
  }

  // For API routes, check for either session token or API key
  if (pathname.startsWith('/api/')) {
    const token = request.cookies.get('pos-token')?.value;
    const apiKey = request.headers.get('x-api-key');

    if (!token && !apiKey) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      );
    }

    return NextResponse.next();
  }

  // For page routes, check session
  const token = request.cookies.get('pos-token')?.value;
  if (!token) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
