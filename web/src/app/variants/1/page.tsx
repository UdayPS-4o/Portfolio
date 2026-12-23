import type { Metadata, Viewport } from "next";
import { Jost, Martian_Mono } from "next/font/google";
import Zoom from "./Zoom";

export const metadata: Metadata = { title: "Powers of Ten" };
export const viewport: Viewport = { themeColor: "#0b1030" };
const jost = Jost({ subsets: ["latin"], variable: "--jost", display: "swap" });
const mono = Martian_Mono({
  subsets: ["latin"],
  variable: "--mono",
  display: "swap",
  weight: ["400", "600"],
});

export default function Page() {
  return <Zoom fonts={`${jost.variable} ${mono.variable}`} />;
}
