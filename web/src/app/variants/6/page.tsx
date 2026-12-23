import type { Metadata, Viewport } from "next";
import { B612, B612_Mono } from "next/font/google";
import Scan from "./Scan";

const sans = B612({ subsets: ["latin"], weight: ["400", "700"], variable: "--sans6", display: "swap" });
const mono = B612_Mono({ subsets: ["latin"], weight: ["400", "700"], variable: "--mono6", display: "swap" });

export const metadata: Metadata = { title: "Baggage scan" };
export const viewport: Viewport = { themeColor: "#ffcc00", colorScheme: "light" };

export default function Page() {
  return (
    <div className={`${sans.variable} ${mono.variable}`}>
      <Scan font={sans.style.fontFamily} />
    </div>
  );
}
