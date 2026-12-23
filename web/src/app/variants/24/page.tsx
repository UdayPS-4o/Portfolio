import type { Metadata, Viewport } from "next";
import { Saira, Saira_Stencil_One } from "next/font/google";
import Harbour from "./Harbour";

export const metadata: Metadata = { title: "Containers" };
export const viewport: Viewport = { themeColor: "#8fd6f7" };
const stencil = Saira_Stencil_One({ weight: "400", subsets: ["latin"], variable: "--stencil" });
const saira = Saira({ subsets: ["latin"], variable: "--saira" });

export default function Page() {
  return <Harbour fonts={`${stencil.variable} ${saira.variable}`} />;
}
