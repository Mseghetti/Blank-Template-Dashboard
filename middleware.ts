import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export async function middleware(req: NextRequest) {
  // TEMPORARY: Allow all requests - cookie detection needs fixing
  return NextResponse.next();
  
  const { pathname } = req.nextUrl;

  // Public routes that don't require authentication
  const publicRoutes = ['/login', '/register', '/auth/callback', '/auth/reset-password'];
  const isPublicRoute = publicRoutes.some(route => pathname.startsWith(route));

  // Check for any Supabase auth cookie (they start with 'sb-')
  const cookies = req.cookies.getAll();
  const hasSession = cookies.some(cookie => 
    cookie.name.startsWith('sb-') && 
    cookie.name.includes('auth') &&
    cookie.value
  );

  // If user is not logged in and trying to access protected route
  if (!hasSession && !isPublicRoute) {
    const redirectUrl = new URL('/login', req.url);
    return NextResponse.redirect(redirectUrl);
  }

  // If user is logged in and trying to access login/register, redirect to dashboard
  if (hasSession && (pathname === '/login' || pathname === '/register')) {
    const redirectUrl = new URL('/dashboard', req.url);
    return NextResponse.redirect(redirectUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     * - api routes (handled separately)
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$|api).*)',
  ],
};
