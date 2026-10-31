import type { Metadata } from "next";
import "./globals.css";
import "@/modules/Room/twentyCollection.css";
import "@/modules/Room/fortyCollection.css";
import "@/modules/Room/readableInterface.css";
import { SaveWarning } from "@/modules/Save/SaveWarning";
import {authRequired} from '@/modules/ParentAccess/policy.mjs';

export const metadata: Metadata = {
  title: "Immortal World · Sky Palace & Cloudhaven",
  description: "Help spirit friends, explore sky islands, and build a home above the clouds.",
};

// This non-secret presentation flag must reflect the running launcher, not the
// machine where next build ran. Static artwork remains normally cacheable.
export const dynamic = 'force-dynamic';

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const protectedMode=authRequired(process.env);
  // Parent pages stay reachable on a shared/blocked device. Each game entrance
  // independently verifies Auth and membership, then mounts the device boundary
  // BEFORE SaveWarning or game readers. No request header is authorization.
  const content=protectedMode?children:<>{children}<SaveWarning/></>;
  return (
    <html lang="en" data-game-theme="ink-jade" data-network-mode={process.env.CLOUD_ISLAND_NETWORK_PREVIEW==='1'?'same-origin':undefined} data-voice-mode={process.env.CLOUD_ISLAND_NETWORK_PREVIEW==='1'||process.env.NODE_ENV==='production'?'disabled':undefined} suppressHydrationWarning>
      <head>
        {/* Already dark: ask Dark Reader not to recolour the authored interface.
            Root-only tolerance handles extension attributes injected before hydration. */}
        <meta name="darkreader-lock" content="" />
        <link rel="stylesheet" href="/fonts/game-fonts.css"/><link rel="stylesheet" href="/jade-ui.css"/>
      </head>
      <body suppressHydrationWarning>{content}</body>
    </html>
  );
}
