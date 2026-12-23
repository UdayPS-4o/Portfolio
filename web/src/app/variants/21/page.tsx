import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import Headcount from "./Headcount";

export const metadata: Metadata = { title: "Headcount" };
export const viewport: Viewport = { themeColor: "#ff6a48" };
const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--bricolage" });

export default function Page() {
  return <Headcount font={bricolage.variable} />;
}
