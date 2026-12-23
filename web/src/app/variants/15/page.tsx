import type { Metadata, Viewport } from "next";
import { Big_Shoulders, Libre_Franklin } from "next/font/google";
import Gallery from "./Gallery";

export const metadata: Metadata = { title: "Anamorph" };
export const viewport: Viewport = { themeColor: "#f4f4f2" };
const big = Big_Shoulders({ subsets: ["latin"], variable: "--big" });
const body = Libre_Franklin({ subsets: ["latin"], variable: "--body" });

export default function Page() {
  return <Gallery fonts={`${big.variable} ${body.variable}`} />;
}
