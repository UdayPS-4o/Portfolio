import { ABOUT, CAPABILITIES, PERSON, SKILLS, project, role } from "../_shared/content";

export type Thing = { id: string; name: string; note: string };
export type Stop = { id: string; nav: string; container: string; things: Thing[] };

const cap = (id: string) => CAPABILITIES.find((c) => c.id === id)!;
const m = (x: { value: string; label: string }) => `${x.value} ${x.label}`;
const akin = role("akin"),
  trad = role("tradyon"),
  del = role("delivo");
const fo = project("fieldops"),
  ehr = project("ehr"),
  ec = project("ecommerce"),
  ti = project("ticketing"),
  ct = project("copytrading");

export const STOPS: Stop[] = [
  { id: "start", nav: "Start", container: "The scanner", things: [] },
  {
    id: "about",
    nav: "About",
    container: "One backpack",
    things: [
      { id: "laptop", name: "Laptop", note: `${cap("product").title}. ${cap("product").body}` },
      { id: "phone", name: "Phone", note: `${cap("automation").title}. ${cap("automation").body}` },
      { id: "tools", name: "Screwdrivers", note: `${cap("reverse").title}. ${cap("reverse").body}` },
      { id: "notebook", name: "Notebook", note: `${cap("llm").title}. ${cap("llm").body}` },
      { id: "flask", name: "Chai flask", note: "Organic, still warm. Allowed through." },
    ],
  },
  {
    id: "delivo",
    nav: "Delivo",
    container: "One shipping crate",
    things: [
      { id: "parcels", name: "Parcels", note: del.metrics.map(m).join(", ") + "." },
      { id: "scanner", name: "Barcode scanner", note: del.points[1] },
      { id: "tablet", name: "Dashboard tablet", note: del.points[2] },
      {
        id: "lock",
        name: "Padlock",
        note: "Auth and role-based access, part of the full stack I owned as first engineer.",
      },
    ],
  },
  {
    id: "tradyon",
    nav: "Tradyon",
    container: "One briefcase",
    things: [
      { id: "globe", name: "Globe", note: trad.points[0] },
      { id: "bars", name: "Bar charts", note: trad.points[1] },
      { id: "bubble", name: "Chat bubble", note: trad.points[2] },
    ],
  },
  {
    id: "akin",
    nav: "Akin",
    container: "One party case",
    things: [
      {
        id: "bands",
        name: "Wristbands",
        note: `${akin.metrics[0].value} ${akin.metrics[0].label} on the community app, which runs invite-only events.`,
      },
      {
        id: "tickets",
        name: "Tickets",
        note: "Booking and digital tickets, on an Express + PostgreSQL API.",
      },
      {
        id: "pin",
        name: "Map pin",
        note: `Map-based member discovery. Events in ${akin.cities!.join(", ")}.`,
      },
      { id: "bell", name: "Bell", note: "Push notifications, alongside OTP/OAuth authentication." },
    ],
  },
  {
    id: "fieldops",
    nav: "Field Ops",
    container: "One carton",
    things: [
      { id: "floppy", name: "Floppy disk", note: fo.points[0] },
      { id: "phone", name: "Phone, wired in", note: fo.points[1] },
      { id: "invoice", name: "Invoice roll", note: fo.points[2] },
    ],
  },
  {
    id: "ehr",
    nav: "EHR",
    container: "One doctor's bag",
    things: [
      { id: "lock", name: "Padlock", note: ehr.points[2] },
      { id: "steth", name: "Stethoscope", note: ehr.points[0] },
      { id: "key", name: "Key", note: ehr.points[1] },
    ],
  },
  {
    id: "ecommerce",
    nav: "Checkout",
    container: "One shopping bag",
    things: [
      { id: "boxes", name: "Tiny boxes", note: ec.points[2] },
      { id: "watch", name: "Stopwatch", note: ec.points[0] },
      { id: "tag", name: "Price tag", note: ec.points[1] },
    ],
  },
  {
    id: "ticketing",
    nav: "Ticketing",
    container: "One flight case",
    things: [
      { id: "tickets", name: "50 tickets", note: ti.points[0] },
      { id: "turnstile", name: "Turnstile", note: ti.points[1] },
      { id: "monitor", name: "Monitor", note: ti.points[2] },
    ],
  },
  {
    id: "copytrading",
    nav: "Copy Trading",
    container: "One hard wallet",
    things: [
      { id: "coins", name: "Paired coins", note: ct.points[2] },
      { id: "chain", name: "Chain", note: ct.points[0] },
      { id: "cube", name: "Block", note: ct.points[1] },
    ],
  },
  {
    id: "skills",
    nav: "Skills",
    container: "Five grey trays",
    things: SKILLS.map((g) => ({ id: g.id, name: g.title, note: g.items.join(", ") })),
  },
  {
    id: "contact",
    nav: "Contact",
    container: "Your belongings",
    things: [
      { id: "phone", name: "Phone", note: PERSON.phone },
      { id: "passport", name: "Passport", note: PERSON.location },
      { id: "keys", name: "Keys", note: PERSON.availability },
    ],
  },
];
export const N = STOPS.length;
export const ABOUT_SHORT = ABOUT;
