import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "DSA Log — Uday PS",
  description:
    "Live log of my NeetCode 250 progress — every submission bucketed by IST day and hour, with LeetCode numbers.",
};

export default function DsaLayout({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ minHeight: "100vh", background: "#070709", color: "#ededf0", cursor: "default" }}>
      {children}
    </div>
  );
}
