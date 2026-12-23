import type { Metadata, Viewport } from "next";
import { Saira_Condensed, Schibsted_Grotesk } from "next/font/google";
import Robot from "./Robot";

export const metadata: Metadata = { title: "Robot Arm" };
export const viewport: Viewport = { themeColor: "#fbfbf6" };
const text = Schibsted_Grotesk({ subsets: ["latin"], variable: "--text" });
const label = Saira_Condensed({ weight: ["600", "700", "800"], subsets: ["latin"], variable: "--label" });

export default function Page() {
  return <Robot fonts={`${text.variable} ${label.variable}`} />;
}
