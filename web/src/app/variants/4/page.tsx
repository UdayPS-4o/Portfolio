import type { Metadata, Viewport } from "next";
import { Libre_Caslon_Display, Libre_Caslon_Text } from "next/font/google";
import Murmuration from "./Murmuration";

const display = Libre_Caslon_Display({
  subsets: ["latin"],
  weight: "400",
  variable: "--display",
  display: "swap",
});
const text = Libre_Caslon_Text({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--text",
  display: "swap",
});

export const metadata: Metadata = { title: "Murmuration" };
export const viewport: Viewport = { themeColor: "#e08a78" };

export default function Page() {
  return <Murmuration fonts={`${display.variable} ${text.variable}`} family={text.style.fontFamily} />;
}
