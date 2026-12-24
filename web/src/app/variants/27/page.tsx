import type { Metadata, Viewport } from "next";
import { Zen_Antique, Zen_Kaku_Gothic_New } from "next/font/google";
import Fold from "./Fold";

export const metadata: Metadata = { title: "Fold" };
export const viewport: Viewport = { themeColor: "#e8553d" };
const antique = Zen_Antique({ weight: "400", subsets: ["latin"], variable: "--antique", display: "swap" });
const gothic = Zen_Kaku_Gothic_New({
  weight: ["500", "700"],
  subsets: ["latin"],
  variable: "--gothic",
  display: "swap",
});

export default function Page() {
  return <Fold fonts={`${antique.variable} ${gothic.variable}`} />;
}
