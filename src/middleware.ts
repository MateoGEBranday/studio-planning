// Site-wide access gate. Every page is behind a viewer password (or an
// admin session, which implies viewer). Without a valid cookie the user
// is redirected to /login. /login itself and the admin login flow are
// allowed without a cookie, as are static assets and the healthcheck.
//
// We deliberately do NOT verify the HMAC here — middleware runs on the
// Edge where node:crypto isn't available and importing @/lib/auth would
// pull in the Node runtime. A "cookie present" check is enough to send
// unauthenticated traffic to the login page; the server components still
// check `isAdmin()` / `isViewer()` with the real HMAC before rendering
// anything sensitive.

import { NextRequest, NextResponse } from "next/server";

const VIEWER_COOKIE = "bsw_viewer";
const ADMIN_COOKIE = "bsw_admin";

// Routes allowed without auth.
const PUBLIC_PATHS = new Set<string>([
  "/login",
  "/admin/login",
  "/robots.txt",
  "/favicon.ico",
]);

function isPublic(pathname: string): boolean {
  if (PUBLIC_PATHS.has(pathname)) return true;
  // Next.js internals + static assets.
  if (pathname.startsWith("/_next/")) return true;
  if (pathname.startsWith("/_vercel/")) return true;
  if (/\.(svg|png|jpe?g|webp|ico|css|js|woff2?|ttf|map|txt)$/i.test(pathname)) return true;
  return false;
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (isPublic(pathname)) return NextResponse.next();

  const hasViewer = req.cookies.get(VIEWER_COOKIE)?.value;
  const hasAdmin = req.cookies.get(ADMIN_COOKIE)?.value;
  if (hasViewer || hasAdmin) return NextResponse.next();

  const loginUrl = new URL("/login", req.url);
  // Preserve where the user tried to go.
  if (pathname !== "/") loginUrl.searchParams.set("next", pathname);
  return NextResponse.redirect(loginUrl);
}

// Match every route except Next internals/static.
export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
