import type { Metadata, Viewport } from "next";
import { IM_Fell_DW_Pica, IM_Fell_English, IM_Fell_English_SC } from "next/font/google";
import Arcana from "./Arcana";

export const metadata: Metadata = {
  title: "Arcana",
  description: "Uday Pratap Singh Parihar's work, dealt as a foil tarot deck.",
};
export const viewport: Viewport = { themeColor: "#1c2f2a", width: "device-width", initialScale: 1 };

const roman = IM_Fell_English({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--fell",
  display: "swap",
});
const sc = IM_Fell_English_SC({ weight: "400", subsets: ["latin"], variable: "--fell-sc", display: "swap" });
const pica = IM_Fell_DW_Pica({
  weight: "400",
  style: "italic",
  subsets: ["latin"],
  variable: "--fell-pica",
  display: "swap",
});

export default function Page() {
  return <Arcana fontClass={`${roman.variable} ${sc.variable} ${pica.variable}`} />;
}
