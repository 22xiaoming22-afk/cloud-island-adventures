import { NextRequest, NextResponse } from "next/server";
import {authorizeParentRequest} from '@/modules/ParentAccess/requests';
import {authRequired} from '@/modules/ParentAccess/policy.mjs';

/** Archived private-world artwork must not be served by the original product. */
export async function proxy(request: NextRequest) {
  let pathname = request.nextUrl.pathname;
  try { pathname = decodeURIComponent(pathname); } catch { return new NextResponse(null, { status: 400 }); }
  if (/^\/assets\/pokemon(?:\/|$)/i.test(pathname)) return new NextResponse(null, { status: 404 });
  // The image optimizer must not provide a second entrance to archived artwork.
  if (pathname === "/_next/image") {
    const source = request.nextUrl.searchParams.get("url") || "";
    if (/\/assets\/pokemon(?:\/|$)/i.test(source)) return new NextResponse(null, { status: 404 });
  }
  const {response}=await authorizeParentRequest(request);
  if(authRequired(process.env)){
    response.headers.set('X-Content-Type-Options','nosniff');
    response.headers.set('Referrer-Policy','no-referrer');
    response.headers.set('X-Frame-Options','SAMEORIGIN');
    response.headers.set('Content-Security-Policy',"frame-ancestors 'self'; object-src 'none'; base-uri 'self'");
    response.headers.set('Permissions-Policy','microphone=(), camera=(), geolocation=()');
  }
  return response;
}
export const config = { matcher: ['/((?!_next/static|_next/webpack-hmr).*)'] };
