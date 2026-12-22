import type { Metadata, Viewport } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import Gallery from "./_shared/Gallery";

const face = Schibsted_Grotesk({ subsets: ["latin"], variable: "--gallery-face", display: "swap" });

export const metadata: Metadata = {
  title: "Pick a portfolio",
  description: "Every version of Uday Pratap Singh's portfolio, side by side.",
};

export const viewport: Viewport = { themeColor: "#0b1030" };

export default function VariantsIndex() {
  return (
    <div className={face.variable}>
      <Gallery />
    </div>
  );
}
