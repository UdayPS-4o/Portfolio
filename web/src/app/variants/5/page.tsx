import { Josefin_Sans, Limelight } from "next/font/google";
import Hotel from "./Hotel";

const lime = Limelight({ weight: "400", subsets: ["latin"], variable: "--v5-lime", display: "swap" });
const jos = Josefin_Sans({ subsets: ["latin"], variable: "--v5-jos", display: "swap" });

export const metadata = { title: "The Undocumented Hotel" };
export const viewport = { themeColor: "#6e1423" };

export default function Page() {
  return (
    <div className={`${lime.variable} ${jos.variable}`}>
      <Hotel />
    </div>
  );
}
