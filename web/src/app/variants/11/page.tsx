import type { Metadata, Viewport } from "next";
import { Andika, Londrina_Solid } from "next/font/google";
import Book from "./Book";

export const metadata: Metadata = { title: "Pop-Up" };
export const viewport: Viewport = { themeColor: "#8fc6c2" };
const londrina = Londrina_Solid({ weight: ["400", "900"], subsets: ["latin"], variable: "--londrina" });
const andika = Andika({ weight: ["400", "700"], subsets: ["latin"], variable: "--andika" });

export default function Page() {
  return <Book fonts={`${londrina.variable} ${andika.variable}`} />;
}
