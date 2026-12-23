import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk } from "next/font/google";
import Teardown from "./Teardown";

const sans = Hanken_Grotesk({ subsets: ["latin"], variable: "--v3-sans", display: "swap" });

export const metadata: Metadata = { title: "Teardown" };
export const viewport: Viewport = { themeColor: "#dbe8f3", width: "device-width", initialScale: 1 };

export default function Page() {
  return <Teardown fontClass={`${sans.variable}`} />;
}
