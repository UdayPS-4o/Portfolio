import type { Metadata, Viewport } from "next";
import { Dela_Gothic_One, Zen_Maru_Gothic } from "next/font/google";
import VendingMachine from "./VendingMachine";

export const metadata: Metadata = { title: "Vending Machine" };
export const viewport: Viewport = { themeColor: "#7fd0ec", viewportFit: "cover" };

const dela = Dela_Gothic_One({ weight: "400", subsets: ["latin"], variable: "--dela" });
const zen = Zen_Maru_Gothic({ weight: ["500", "700", "900"], subsets: ["latin"], variable: "--zen" });

export default function Page() {
  return <VendingMachine fonts={`${dela.variable} ${zen.variable}`} />;
}
