import type { Metadata, Viewport } from "next";
import { Public_Sans, Syncopate } from "next/font/google";
import Liftoff from "./Liftoff";

const sans = Public_Sans({ subsets: ["latin"], variable: "--lo-sans", display: "swap" });
const worm = Syncopate({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--lo-worm",
  display: "swap",
});

export const metadata: Metadata = { title: "Liftoff" };
export const viewport: Viewport = { themeColor: "#f9c3a2" };

export default function Page() {
  return (
    <div className={`${sans.variable} ${worm.variable}`}>
      <Liftoff />
    </div>
  );
}
