import type { Metadata, Viewport } from "next";
import { Gabarito, Rethink_Sans } from "next/font/google";
import House from "./House";

export const metadata: Metadata = { title: "Cutaway" };
export const viewport: Viewport = { themeColor: "#f9cfa0", viewportFit: "cover" };

const signs = Gabarito({ subsets: ["latin"], variable: "--signs" });
const text = Rethink_Sans({ subsets: ["latin"], variable: "--text" });

export default function Page() {
  return <House fonts={`${signs.variable} ${text.variable}`} />;
}
