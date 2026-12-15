import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "DSA Log — Uday PS",
  description: "Daily DSA practice log.",
  robots: { index: false, follow: false },
};

export default function ShareLayout({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ minHeight: "100vh", background: "#070709", color: "#ededf0", cursor: "default" }}>
      {children}
    </div>
  );
}
