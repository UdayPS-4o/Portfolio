import { notFound } from "next/navigation";
import LinkGate from "./LinkGate";

/** Share links look like /k7m3xq2 — same alphabet and length the API generates. */
const CODE_RE = /^[a-hjkmnp-z2-9]{7}$/;

export default async function SharePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!CODE_RE.test(code)) notFound();
  return <LinkGate code={code} />;
}
