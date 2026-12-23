import type { Metadata, Viewport } from "next";
import { Overpass } from "next/font/google";
import Metro from "./Metro";

export const metadata: Metadata = { title: "Next Stop" };
export const viewport: Viewport = { themeColor: "#ffffff" };
const overpass = Overpass({ subsets: ["latin"], variable: "--overpass" });

export default function Page() {
  return <Metro font={overpass.variable} />;
}
