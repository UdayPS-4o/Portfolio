import type { Metadata, Viewport } from "next";
import { Gloock, Outfit } from "next/font/google";
import OneLine from "./OneLine";

export const metadata: Metadata = { title: "One Line" };
export const viewport: Viewport = { themeColor: "#f8b2c0", viewportFit: "cover" };
const gloock = Gloock({ weight: "400", subsets: ["latin"], variable: "--gloock" });
const outfit = Outfit({ subsets: ["latin"], variable: "--outfit" });

export default function Page() {
  return <OneLine fonts={`${gloock.variable} ${outfit.variable}`} />;
}
