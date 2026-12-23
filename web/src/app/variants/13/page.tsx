import type { Metadata, Viewport } from "next";
import { Bangers, Comic_Neue } from "next/font/google";
import Comic from "./Comic";

export const metadata: Metadata = { title: "Issue No. 1" };
export const viewport: Viewport = { themeColor: "#ffde00", viewportFit: "cover" };
const bangers = Bangers({ weight: "400", subsets: ["latin"], variable: "--bang" });
const neue = Comic_Neue({ weight: ["400", "700"], subsets: ["latin"], variable: "--neue" });

export default function Page() {
  return <Comic fonts={`${bangers.variable} ${neue.variable}`} />;
}
