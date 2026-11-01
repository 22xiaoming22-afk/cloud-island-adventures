import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const dynamic = "force-static";

const imageData = new Map<string, string>();

function localImage(file: string, mime: string): string {
  const cached = imageData.get(file);
  if (cached) return cached;
  const data = `data:${mime};base64,${readFileSync(join(process.cwd(), "public", file)).toString("base64")}`;
  imageData.set(file, data);
  return data;
}

/** Fixed public artwork only: never inspect a request, account, cookie or save. */
export function GET() {
  const art = localImage("assets/cultivation/sky-palace-hero.png", "image/png");
  const copy = localImage("assets/brand/skysprig-share-copy.svg", "image/svg+xml");
  const title = localImage("assets/brand/skysprig-title-zh.svg", "image/svg+xml");
  const mark = localImage("assets/brand/skysprig-mark.svg", "image/svg+xml");

  return new ImageResponse(
    createElement("div", {
      style: {
        width: "100%",
        height: "100%",
        display: "flex",
        position: "relative",
        overflow: "hidden",
        backgroundColor: "#0b1110",
      },
    },
    createElement("img", {
      src: art,
      width: 1200,
      height: 630,
      alt: "",
      style: { position: "absolute", inset: 0, objectFit: "cover", objectPosition: "center" },
    }),
    createElement("div", {
      style: {
        display: "flex",
        position: "absolute",
        left: 0,
        top: 0,
        width: 1200,
        height: 630,
        backgroundImage: "linear-gradient(90deg, rgba(7,18,13,0.98) 0%, rgba(7,18,13,0.89) 36%, rgba(7,18,13,0.35) 67%, rgba(7,18,13,0.03) 100%)",
      },
    }),
    createElement("div", {
      style: {
        display: "flex",
        position: "absolute",
        left: 0,
        bottom: 0,
        width: 1200,
        height: 200,
        backgroundImage: "linear-gradient(0deg, rgba(7,18,13,0.79), rgba(7,18,13,0))",
      },
    }),
    createElement("img", {
      src: mark,
      width: 72,
      height: 72,
      alt: "",
      style: { position: "absolute", left: 80, top: 158 },
    }),
    createElement("img", {
      src: copy,
      width: 1200,
      height: 630,
      alt: "Skysprig. A little world above the clouds. Invited preview. skysprig.com",
      style: { position: "absolute", inset: 0 },
    }),
    createElement("img", {
      src: title,
      width: 440,
      height: 100,
      alt: "雲島冒險記",
      style: { position: "absolute", left: 80, top: 276 },
    }),
    createElement("div", {
      style: { display: "flex", position: "absolute", left: 82, top: 442, width: 56, height: 1, backgroundColor: "#ceb783" },
    }),
    createElement("div", {
      style: { display: "flex", position: "absolute", left: 83, top: 483, width: 6, height: 6, borderRadius: 3, backgroundColor: "#c9e6b7" },
    })),
    {
      width: 1200,
      height: 630,
      // All fixed lettering is local SVG outlines. No Satori font or emoji
      // lookup is needed, including when generating this card without network.
      fonts: [],
      headers: {
        "Cache-Control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800",
        "X-Content-Type-Options": "nosniff",
      },
    },
  );
}
