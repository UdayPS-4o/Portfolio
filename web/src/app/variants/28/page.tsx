import type { Metadata, Viewport } from "next";
import { Onest } from "next/font/google";
import Site from "./Site";

export const metadata: Metadata = { title: "Z-Index" };
export const viewport: Viewport = { themeColor: "#ffc62b" };
const onest = Onest({ subsets: ["latin"], variable: "--onest" });

export default function Page() {
  return <Site font={onest.variable} />;
}
