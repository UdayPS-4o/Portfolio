import type { Metadata, Viewport } from "next";
import { Modak, Nunito } from "next/font/google";
import HotAir from "./HotAir";

export const metadata: Metadata = { title: "Hot Air" };
export const viewport: Viewport = { themeColor: "#fff3b0" };
const modak = Modak({ weight: "400", subsets: ["latin"], variable: "--modak" });
const nunito = Nunito({ subsets: ["latin"], variable: "--nunito" });

export default function Page() {
  return <HotAir fonts={`${modak.variable} ${nunito.variable}`} />;
}
