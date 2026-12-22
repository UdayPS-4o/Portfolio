import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk, DM_Mono } from "next/font/google";
import Teardown from "./Teardown";

const sans = Hanken_Grotesk({ subsets: ["latin"], variable: "--v3-sans", display: "swap" });
const mono = DM_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--v3-mono", display: "swap" });

export const metadata: Metadata = { title: "Teardown" };
export const viewport: Viewport = { themeColor: "#d4d2ca", width: "device-width", initialScale: 1 };

export default function Page() {
  return <Teardown fontClass={`${sans.variable} ${mono.variable}`} />;
}
