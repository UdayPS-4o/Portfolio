import type { Metadata, Viewport } from "next";
import { Darker_Grotesque, DotGothic16 } from "next/font/google";
import Groovebox from "./Groovebox";

export const metadata: Metadata = { title: "Groovebox" };
export const viewport: Viewport = { themeColor: "#ffd3bf" };
const text = Darker_Grotesque({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800", "900"],
  variable: "--text",
});
const dot = DotGothic16({ subsets: ["latin"], weight: "400", variable: "--dot" });

export default function Page() {
  return <Groovebox fonts={`${text.variable} ${dot.variable}`} />;
}
