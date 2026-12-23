import type { Metadata, Viewport } from "next";
import { Jost } from "next/font/google";
import Zoom from "./Zoom";

export const metadata: Metadata = { title: "Powers of Ten" };
export const viewport: Viewport = { themeColor: "#1d36a0" };
const jost = Jost({ subsets: ["latin"], variable: "--jost", display: "swap" });

export default function Page() {
  return <Zoom fonts={jost.variable} />;
}
