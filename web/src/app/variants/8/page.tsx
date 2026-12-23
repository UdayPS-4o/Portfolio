import type { Metadata, Viewport } from "next";
import { Bagel_Fat_One, Figtree } from "next/font/google";
import Machine from "./Machine";

export const metadata: Metadata = { title: "Chain Reaction" };
export const viewport: Viewport = { themeColor: "#d3e8dc" };
const bagel = Bagel_Fat_One({ weight: "400", subsets: ["latin"], variable: "--bagel" });
const fig = Figtree({ subsets: ["latin"], variable: "--fig" });

export default function Page() {
  return <Machine fonts={`${bagel.variable} ${fig.variable}`} />;
}
