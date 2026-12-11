import { NextResponse, type NextRequest } from 'next/server';

/** Arabic is the default locale with no prefix; English lives under /en. */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith('/en') || pathname.startsWith('/ar')) {
    if (pathname === '/ar' || pathname.startsWith('/ar/')) {
      const url = req.nextUrl.clone(); url.pathname = pathname.replace(/^\/ar/, '') || '/';
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }
  const url = req.nextUrl.clone(); url.pathname = `/ar${pathname}`;
  return NextResponse.rewrite(url);
}

export const config = { matcher: ['/((?!_next|api|favicon|.*\\..*).*)'] };
