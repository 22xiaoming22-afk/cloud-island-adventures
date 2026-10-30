import { NextRequest, NextResponse } from "next/server";

/** Archived private-world artwork must not be served by the original product. */
export function proxy(request: NextRequest) {
  let pathname = request.nextUrl.pathname;
  try { pathname = decodeURIComponent(pathname); } catch { return new NextResponse(null, { status: 400 }); }
  if (/^\/assets\/pokemon(?:\/|$)/i.test(pathname)) return new NextResponse(null, { status: 404 });
  // The image optimizer must not provide a second entrance to archived artwork.
  if (pathname === "/_next/image") {
    const source = request.nextUrl.searchParams.get("url") || "";
    if (/\/assets\/pokemon(?:\/|$)/i.test(source)) return new NextResponse(null, { status: 404 });
  }
  return NextResponse.next();
}
export const config = { matcher: ["/assets/:path*", "/_next/image"] };
