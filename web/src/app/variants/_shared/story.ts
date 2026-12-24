/* ---------------------------------------------------------------------------
   How the portfolio is told: the chapters in order, the years, and what happens
   inside each piece of work. Every line restates a fact from content.ts, so the
   3D scenes have something true to act out. Change a fact there first.
   --------------------------------------------------------------------------- */
import { PROJECTS, ROLES, type ProjectId, type Role } from "./content";

export type ChapterId = "intro" | "about" | "experience" | "projects" | "skills" | "education" | "contact";
export type Chapter = { id: ChapterId; title: string; intro: string; items: { id: string; label: string }[] };

/** The words a visitor looks for. Menus, signs and labels use these titles, never a scene's nickname. */
export const CHAPTERS: Chapter[] = [
  { id: "intro", title: "Intro", intro: "", items: [] },
  { id: "about", title: "About", intro: "", items: [] },
  {
    id: "experience",
    title: "Experience",
    intro: "Three companies, twice as founding engineer.",
    items: ROLES.map((r) => ({ id: r.id, label: r.company })),
  },
  {
    id: "projects",
    title: "Projects",
    intro: "Five systems that had to work where no documentation helped or no delay was allowed.",
    items: PROJECTS.map((p) => ({ id: p.id, label: p.short })),
  },
  { id: "skills", title: "Skills", intro: "", items: [] },
  { id: "education", title: "Education", intro: "", items: [] },
  { id: "contact", title: "Contact", intro: "", items: [] },
];
export const chapter = (id: ChapterId): Chapter => CHAPTERS.find((c) => c.id === id)!;

/** What moves through the system, step by step. `name` fits on a part of a scene, `does` is the sentence beside it. */
export type Step = { name: string; does: string };

export const ROLE_FLOW: Record<Role["id"], Step[]> = {
  akin: [
    { name: "Sign in", does: "OTP or OAuth opens the app." },
    { name: "Find", does: "Members show up on a map." },
    { name: "Book", does: "An invite-only event in Delhi, Mumbai, New York or Dubai." },
    { name: "Ticket", does: "A digital ticket lands in the app." },
    { name: "Notify", does: "Push notifications keep everyone posted." },
    { name: "Update", does: "New versions go out over the air." },
  ],
  tradyon: [
    { name: "Question", does: "A customer asks the chatbot about global trade." },
    { name: "Dify workflow", does: "Agentic steps split the question up." },
    { name: "BigQuery", does: "Each step looks at real trade data." },
    { name: "Answer", does: "The reply is grounded in what came back." },
    { name: "Chart", does: "Charts and graphs are drawn into the answer." },
  ],
  delivo: [
    { name: "Order", does: "A shipment enters through the REST API." },
    { name: "Carrier", does: "Bluedart, Bombino Exp and other partners take it on." },
    { name: "Compliance", does: "International shipping rules are met." },
    { name: "Track", does: "Live shipment data flows back." },
    { name: "Dashboard", does: "Clients and warehouse staff read it without technical help." },
  ],
};

export const PROJECT_FLOW: Record<ProjectId, Step[]> = {
  fieldops: [
    { name: "WhatsApp", does: "A catalog message comes in." },
    { name: "Gemini agent", does: "It reads the message and checks live ERP data." },
    { name: "DBF ORM", does: "The order is written to the original FoxPro files." },
    { name: "Desktop ERP", does: "The old software keeps running, unchanged." },
    { name: "Web and mobile", does: "Socket.IO shows invoices, stock and reports in real time." },
  ],
  ehr: [
    { name: "Watch", does: "Study the requests the web app sends." },
    { name: "Decode", does: "Work out their undocumented format." },
    { name: "Wrap", does: "An API handles sign-in and session state." },
    { name: "Create", does: "A patient is added by a call, with no screens." },
    { name: "Schedule", does: "The appointment is booked the same way." },
  ],
  ecommerce: [
    { name: "Monitor", does: "Watch for restocks and price drops." },
    { name: "Trigger", does: "Stock appears and checkout starts at once." },
    { name: "Checkout", does: "Requests go out directly, 500+ at a time." },
    { name: "Order", does: "Under 2 seconds for each one." },
    { name: "Dashboard", does: "Every order in one place, on GCP Cloud Run." },
  ],
  ticketing: [
    { name: "Controller", does: "One place starts everything." },
    { name: "50 sessions", does: "Separate Firefox profiles run side by side." },
    { name: "Queue", does: "Over a million users arrive in the same second." },
    { name: "Timing", does: "Requests are tuned for the on-sale moment." },
    { name: "Monitor", does: "Queue progress and seats, live for every session." },
  ],
  copytrading: [
    { name: "Watch", does: "Follow target wallets through RPC nodes." },
    { name: "Decode", does: "Read what a swap was meant to do." },
    { name: "Allocate", does: "Each copier wallet has its own share." },
    { name: "Mirror", does: "The trade lands by the next block." },
  ],
};

/** The years, oldest first. Undated work (Field Ops) is left out on purpose. `to` is empty for something ongoing. */
export type TimelineItem = {
  at: string;
  to?: string;
  label: string;
  what: string;
  kind: "work" | "project" | "study";
  id?: string;
};
export const TIMELINE: TimelineItem[] = [
  { at: "Jan 2023", to: "Feb 2025", label: "Delivo", what: "Founding Engineer", kind: "work", id: "delivo" },
  { at: "2023", to: "2027", label: "IPS Academy", what: "B.Tech, Computer Science", kind: "study" },
  { at: "2023", label: "E-commerce Automation", what: "Myntra · Flipkart", kind: "project", id: "ecommerce" },
  { at: "2023", label: "High-Concurrency Ticketing", what: "BookMyShow", kind: "project", id: "ticketing" },
  { at: "2024", label: "Real-Time Copy Trading", what: "Solana + EVM", kind: "project", id: "copytrading" },
  { at: "2025", label: "EHR Automation", what: "eClinicalWorks", kind: "project", id: "ehr" },
  {
    at: "May 2025",
    to: "Jul 2025",
    label: "Tradyon",
    what: "Software Engineer Intern",
    kind: "work",
    id: "tradyon",
  },
  { at: "Dec 2025", label: "Akin", what: "Founding Engineer", kind: "work", id: "akin" },
];
