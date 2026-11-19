import { NextRequest, NextResponse } from "next/server";
import {authorizeParentRequest} from '@/modules/ParentAccess/requests';
import {speakingRequestContext} from '@/modules/ParentAccess/speakingAccess';
import {authRequired} from '@/modules/ParentAccess/policy.mjs';
import {isPrivateSeoPath,SITE_INDEXING_ENABLED} from '@/modules/Marketing/seo';
import {allowCoinMicrophone} from '@/modules/Operations/coinMicrophone';

/** Archived private-world artwork must not be served by the original product. */
export async function proxy(request: NextRequest) {
  let pathname = request.nextUrl.pathname;
  try { pathname = decodeURIComponent(pathname); } catch { return new NextResponse(null, { status: 400,headers:{'X-Robots-Tag':'noindex, nofollow'} }); }
  if (/^\/assets\/pokemon(?:\/|$)/i.test(pathname)) return new NextResponse(null, { status: 404 });
  // Local equipment, motion and audio review documents are not game entrances.
  // Do not disturb the live cave/companion missions or the parent question bank.
  if (process.env.NODE_ENV==='production'&&/^\/labs\/(?:hero-equipment|speaking-motion|speech-preview|transaction-check)(?:\/|$)/i.test(pathname)){
    return new NextResponse(null,{status:404,headers:{'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'}});
  }
  // The image optimizer must not provide a second entrance to archived artwork.
  if (pathname === "/_next/image") {
    const source = request.nextUrl.searchParams.get("url") || "";
    if (/\/assets\/pokemon(?:\/|$)/i.test(source)) return new NextResponse(null, { status: 404 });
  }
  const {response,userId,verifiedClient}=await authorizeParentRequest(request);
  // The legacy starter is exclusively oral, not general island exploration.
  if(response.status===200&&/^\/island\/starter\.html\/?$/i.test(pathname)){
    const access=await speakingRequestContext(request,undefined,true);
    if(!access.allowed)return access.finish(new NextResponse(null,{status:404,headers:{'X-Robots-Tag':'noindex, nofollow'}}));
  }
  // Preserve Auth's status, redirect, cookies and cache policy. Search engines
  // never receive a special bypass, including when their User-Agent is a bot.
  if(!SITE_INDEXING_ENABLED||isPrivateSeoPath(pathname))response.headers.set('X-Robots-Tag','noindex, nofollow');
  if(authRequired(process.env)){
    response.headers.set('X-Content-Type-Options','nosniff');
    // Native POST forms inherit this page policy. no-referrer makes their
    // Origin null, which our strict CSRF check correctly rejects. Keep the
    // origin for same-site forms without leaking referrers to other sites;
    // email callback URLs still suppress even same-origin token referrers.
    response.headers.set('Referrer-Policy',/^\/auth(?:\/|$)/i.test(pathname)?'no-referrer':'same-origin');
    response.headers.set('X-Frame-Options','SAMEORIGIN');
    response.headers.set('Content-Security-Policy',"frame-ancestors 'self'; object-src 'none'; base-uri 'self'");
    response.headers.set('Permissions-Policy','microphone=(), camera=(), geolocation=()');
    if(pathname==='/parents/adult-speaking'){
      // Only this top-level document can prompt after the server checks the grant.
      response.headers.set('Permissions-Policy','microphone=(self), camera=(), geolocation=()');
      response.headers.set('Content-Security-Policy',"frame-ancestors 'none'; object-src 'none'; base-uri 'self'");
      response.headers.set('X-Frame-Options','DENY');
    }else if(response.status===200&&await allowCoinMicrophone(request,userId,verifiedClient)){
      response.headers.set('Permissions-Policy','microphone=(self), camera=(), geolocation=()');
    }
  }
  return response;
}
export const config = { matcher: ['/((?!_next/static|_next/webpack-hmr).*)'] };
