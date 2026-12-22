import type { Metadata } from "next";
import type { ReactNode } from "react";
import VariantDock from "./_shared/VariantDock";
import "./variants.css";

export const metadata: Metadata = {
  title: { default: "Variants", template: "%s — Uday Pratap Singh" },
  robots: { index: false, follow: false },
};

export default function VariantsLayout({ children }: { children: ReactNode }) {
  return (
    <div data-variants="">
      {children}
      <VariantDock />
    </div>
  );
}
