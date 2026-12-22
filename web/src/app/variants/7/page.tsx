import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import Board from "./Board";
import Posters from "./Posters";
import s from "./board.module.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--archivo", display: "swap" });

export const metadata: Metadata = { title: "Trivision" };
export const viewport: Viewport = { themeColor: "#e30613" };

export default function Page() {
  return (
    <div data-variant="7" className={`${archivo.variable} ${s.root}`}>
      <noscript>
        <style>{`[data-poster]{position:relative!important;opacity:1!important;pointer-events:auto!important}[data-live]{position:static!important}[data-stage]{position:static!important}`}</style>
      </noscript>
      <Board>
        <Posters />
      </Board>
    </div>
  );
}
