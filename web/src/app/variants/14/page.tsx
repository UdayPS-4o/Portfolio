import type { Metadata, Viewport } from "next";
import { M_PLUS_Rounded_1c } from "next/font/google";
import Keys from "./Keys";

export const metadata: Metadata = { title: "Keys" };
export const viewport: Viewport = { themeColor: "#cfc6e2", viewportFit: "cover" };
const mplus = M_PLUS_Rounded_1c({
  weight: ["500", "700", "800", "900"],
  subsets: ["latin"],
  variable: "--mplus",
});

export default function Page() {
  return <Keys font={mplus.variable} />;
}
