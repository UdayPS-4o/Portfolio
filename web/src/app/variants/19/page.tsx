import type { Metadata, Viewport } from "next";
import { Forum, Mulish } from "next/font/google";
import Impossible from "./Impossible";

export const metadata: Metadata = { title: "Impossible" };
export const viewport: Viewport = { themeColor: "#fbdcbd" };
const forum = Forum({ weight: "400", subsets: ["latin"], variable: "--forum" });
const mulish = Mulish({ subsets: ["latin"], variable: "--mulish" });

export default function Page() {
  return <Impossible fonts={`${forum.variable} ${mulish.variable}`} />;
}
