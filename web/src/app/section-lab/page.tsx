import type { Metadata } from "next";
import LabClient from "./LabClient";

export const metadata: Metadata = {
  title: "Section Lab",
  robots: { index: false, follow: false },
};

export default function SectionLabPage() {
  return <LabClient />;
}
