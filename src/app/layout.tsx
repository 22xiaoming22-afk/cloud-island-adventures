import type {Viewport} from 'next';
import {rootMetadata} from '@/modules/Marketing/seo';
import "./globals.css";
import "@/modules/Room/twentyCollection.css";
import "@/modules/Room/fortyCollection.css";
import "@/modules/Room/readableInterface.css";

export const metadata=rootMetadata();
export const viewport:Viewport={themeColor:'#0b1110',colorScheme:'dark'};

// This non-secret presentation flag must reflect the running launcher, not the
// machine where next build ran. Static artwork remains normally cacheable.
export const dynamic = 'force-dynamic';

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // Public and account pages must never mount local progress readers. The
  // independent game entrances own Auth, device checks and SaveWarning.
  return (
    <html lang="zh-Hant" data-game-theme="ink-jade" data-account-game={process.env.CLOUD_ISLAND_NETWORK_PREVIEW==='1'||process.env.NODE_ENV==='production'?'single':undefined} data-network-mode={process.env.CLOUD_ISLAND_NETWORK_PREVIEW==='1'?'same-origin':undefined} data-voice-mode={process.env.CLOUD_ISLAND_NETWORK_PREVIEW==='1'||process.env.NODE_ENV==='production'?'disabled':undefined} suppressHydrationWarning>
      <head>
        {/* Already dark: ask Dark Reader not to recolour the authored interface.
            Root-only tolerance handles extension attributes injected before hydration. */}
        <meta name="darkreader-lock" content="" />
        <link rel="stylesheet" href="/fonts/game-fonts.css"/><link rel="stylesheet" href="/jade-ui.css"/>
      </head>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
