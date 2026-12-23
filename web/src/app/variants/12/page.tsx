import type { Metadata, Viewport } from "next";
import { Alegreya, Alegreya_Sans } from "next/font/google";
import Atlas from "./Atlas";

export const metadata: Metadata = { title: "Terra Incognita" };
export const viewport: Viewport = { themeColor: "#f3e4cd" };
const serif = Alegreya({ subsets: ["latin"], style: ["normal", "italic"], variable: "--alegreya" });
const sans = Alegreya_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700", "800"],
  variable: "--alegreya-sans",
});

export default function Page() {
  return <Atlas fonts={`${serif.variable} ${sans.variable}`} />;
}
