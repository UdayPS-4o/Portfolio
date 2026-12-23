import type { Metadata, Viewport } from "next";
import { Lexend } from "next/font/google";
import Booklet from "./Booklet";

export const metadata: Metadata = { title: "Instructions Not Included" };
export const viewport: Viewport = { themeColor: "#cfe3ee" };
const lexend = Lexend({ subsets: ["latin"], variable: "--lex" });

export default function Page() {
  return <Booklet font={lexend.variable} />;
}
