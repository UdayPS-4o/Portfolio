import type { Metadata, Viewport } from "next";
import { Karla, Sorts_Mill_Goudy } from "next/font/google";
import Tree from "./Tree";

export const metadata: Metadata = { title: "Root Access" };
export const viewport: Viewport = { themeColor: "#e9c3bd" };
const goudy = Sorts_Mill_Goudy({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--goudy",
});
const karla = Karla({ subsets: ["latin"], variable: "--karla" });

export default function Page() {
  return <Tree fonts={`${goudy.variable} ${karla.variable}`} />;
}
