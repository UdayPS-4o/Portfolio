import type { Metadata, Viewport } from "next";
import { Mukta, Shrikhand, Yatra_One } from "next/font/google";
import Client from "./Client";

const shri = Shrikhand({ weight: "400", subsets: ["latin"], variable: "--f-shri" });
const yatra = Yatra_One({ weight: "400", subsets: ["devanagari", "latin"], variable: "--f-yatra" });
const mukta = Mukta({ weight: ["400", "500", "700", "800"], subsets: ["latin"], variable: "--f-mukta" });

export const metadata: Metadata = { title: "Horn OK Please" };
export const viewport: Viewport = { themeColor: "#ffb400" };

export default function Page() {
  return <Client fonts={`${shri.variable} ${yatra.variable} ${mukta.variable}`} />;
}
