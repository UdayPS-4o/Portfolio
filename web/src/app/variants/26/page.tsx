import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible, Gochi_Hand } from "next/font/google";
import Whiteboard from "./Whiteboard";

export const metadata: Metadata = { title: "Whiteboard" };
export const viewport: Viewport = { themeColor: "#f1f5f9" };
const hand = Gochi_Hand({ weight: "400", subsets: ["latin"], variable: "--hand" });
const text = Atkinson_Hyperlegible({ weight: ["400", "700"], subsets: ["latin"], variable: "--text" });

export default function Page() {
  return <Whiteboard fonts={`${hand.variable} ${text.variable}`} />;
}
