import type { Metadata } from "next";
import "./globals.css";
import "@/modules/Room/twentyCollection.css";
import "@/modules/Room/fortyCollection.css";
import "@/modules/Room/readableInterface.css";
import { SaveWarning } from "@/modules/Save/SaveWarning";

export const metadata: Metadata = {
  title: "Immortal World · Sky Palace & Cloudhaven",
  description: "Help spirit friends, explore sky islands, and build a home above the clouds.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-game-theme="ink-jade" suppressHydrationWarning>
      <head>
        {/* Already dark: ask Dark Reader not to recolour the authored interface.
            Root-only tolerance handles extension attributes injected before hydration. */}
        <meta name="darkreader-lock" content="" />
        <link rel="stylesheet" href="/fonts/game-fonts.css"/><link rel="stylesheet" href="/jade-ui.css"/>
      </head>
      <body suppressHydrationWarning>{children}<SaveWarning /></body>
    </html>
  );
}
