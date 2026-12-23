/* ---------------------------------------------------------------------------
   Single source of truth for every variant.
   Edit a fact here and every variant picks it up.

   Order of authority: the current resume (public/Resume__Uday_PS.pdf) first,
   then the live portfolio copy (src/lib/projects.ts) for work the resume leaves out.
   --------------------------------------------------------------------------- */

export type Metric = { value: string; label: string };

export type Role = {
  id: "akin" | "tradyon" | "delivo";
  company: string;
  title: string;
  place: string;
  mode: "Remote" | "Onsite";
  start: string; // display
  end: string; // display
  startISO: string;
  endISO: string | null; // null = present
  line: string; // one-sentence version
  points: string[];
  metrics: Metric[];
  stack: string[];
  cities?: string[];
};

export type ProjectId = "fieldops" | "ehr" | "ecommerce" | "ticketing" | "copytrading";

export type Project = {
  id: ProjectId;
  title: string;
  short: string; // compact label for tight 3D spaces
  client: string;
  year?: string;
  role: string;
  tagline: string;
  summary: string;
  points: string[];
  metric: Metric;
  stack: string[];
};

export type SkillGroup = { id: string; title: string; items: string[] };

export const PERSON = {
  name: "Uday Pratap Singh Parihar",
  shortName: "Uday Pratap Singh",
  first: "Uday",
  handle: "UdayPS",
  headline: "Full-stack engineer, automation and reverse engineering",
  location: "Indore, India",
  coords: { lat: 22.7196, lon: 75.8577 },
  timeZone: "Asia/Kolkata",
  summary:
    "3+ years of shipping web and mobile products, twice as founding engineer. I build LLM agents, high-throughput automation, and integrations where documentation is limited.",
  availability: "Open to remote contract or full-time work.",
  email: "work@udayps.com",
  emailHref: "mailto:work@udayps.com",
  phone: "+91 88199 23334",
  phoneHref: "tel:+918819923334",
  site: "portfolio.udayps.com",
  github: "https://github.com/UdayPS-4o",
  githubLabel: "github.com/UdayPS-4o",
  linkedin: "https://www.linkedin.com/in/uday-ps/",
  linkedinLabel: "linkedin.com/in/uday-ps",
  resume: "/Resume__Uday_PS.pdf",
} as const;

export const ABOUT: string[] = [
  "Full-stack developer drawn to the hard, undocumented edges of software. The work splits two ways: shipping clean product features people actually use, and building automation that runs at a scale the original system was never designed to expect.",
  "Twice a founding engineer: first on a logistics platform owned end to end, now on a community app live on the App Store and Play Store. In between, LLM agents wired into a production chatbot, and undocumented APIs turned into something dependable.",
  "The through-line is a stubborn curiosity about how things actually work under the hood, and the patience to turn that understanding into something dependable.",
];

export const ROLES: Role[] = [
  {
    id: "akin",
    company: "Akin",
    title: "Founding Engineer",
    place: "Mumbai, India",
    mode: "Remote",
    start: "Dec 2025",
    end: "Present",
    startISO: "2025-12",
    endISO: null,
    line: "A community app for invite-only events, built and shipped to the App Store and Play Store.",
    points: [
      "6,000+ registrations on the React Native (Expo) community app I built and shipped to the App Store and Play Store, with invite-only events in Delhi, Mumbai, New York and Dubai.",
      "Delivered booking, digital tickets, map-based member discovery, push notifications and OTP/OAuth authentication on an Express + PostgreSQL API, with EAS builds and over-the-air updates.",
    ],
    metrics: [
      { value: "6,000+", label: "registrations" },
      { value: "4", label: "cities: Delhi, Mumbai, New York, Dubai" },
      { value: "2", label: "app stores" },
    ],
    stack: ["React Native", "Expo", "EAS", "Express", "PostgreSQL", "OTP / OAuth", "Push notifications"],
    cities: ["Delhi", "Mumbai", "New York", "Dubai"],
  },
  {
    id: "tradyon",
    company: "Tradyon",
    title: "Software Engineer Intern",
    place: "Bengaluru, India",
    mode: "Onsite",
    start: "May 2025",
    end: "Jul 2025",
    startISO: "2025-05",
    endISO: "2025-07",
    line: "Agentic LLM workflows that ground a customer-facing chatbot in real global trade data.",
    points: [
      "Grounded chatbot answers in real global trade data by designing and building agentic LLM workflows in Dify that orchestrate multi-step model calls against BigQuery.",
      "Added generated charts and graphs to chat answers by extending the app’s data and services layer.",
      "Improved UX and reliability of a live, customer-facing chatbot, with production features and fixes in Next.js and React Native.",
    ],
    metrics: [
      { value: "Live", label: "customer-facing chatbot" },
      { value: "2", label: "platforms: web and mobile" },
    ],
    stack: ["Dify", "BigQuery", "LLM workflows", "Next.js", "React Native"],
  },
  {
    id: "delivo",
    company: "Delivo",
    title: "Founding Engineer",
    place: "Mumbai, India",
    mode: "Remote",
    start: "Jan 2023",
    end: "Feb 2025",
    startISO: "2023-01",
    endISO: "2025-02",
    line: "An international logistics platform, owned end to end as first engineer.",
    points: [
      "9,000+ users and 100k+ shipments on a logistics platform whose full stack I owned as first engineer: architecture, REST APIs, database design, auth, role-based access and integrations.",
      "Integrated Bluedart, Bombino Exp and other carrier and partner systems under international shipping compliance, and handled deployment, monitoring and production support.",
      "Turned live shipment data into client and warehouse dashboards for non-technical operations staff.",
    ],
    metrics: [
      { value: "9,000+", label: "users" },
      { value: "100k+", label: "shipments" },
    ],
    stack: [
      "Architecture",
      "REST APIs",
      "Database design",
      "Role-based access",
      "Carrier integrations",
      "Dashboards",
    ],
  },
];

export const PROJECTS: Project[] = [
  {
    id: "fieldops",
    title: "Field Operations Platform",
    short: "Field Ops",
    client: "FMCG distribution",
    role: "Freelance, full stack",
    tagline:
      "A legacy FoxPro ERP gets a web app, a mobile app and an AI agent, without changing the desktop software.",
    summary:
      "Gave a legacy FoxPro/DBF ERP a web and Android/iOS app through a custom DBF ORM that reads and writes the original data files, so the desktop software keeps running unchanged.",
    points: [
      "Wrote a custom DBF ORM that reads and writes the original FoxPro data files in place.",
      "Built a WhatsApp AI agent (Gemini) that answers queries from live ERP data and turns catalog messages into confirmed orders.",
      "Shipped invoicing, stock transfers and reporting with real-time Socket.IO updates.",
    ],
    metric: { value: "0", label: "changes to the desktop software" },
    stack: ["DBF ORM", "FoxPro", "Gemini", "WhatsApp", "Socket.IO", "Android / iOS"],
  },
  {
    id: "ehr",
    title: "EHR Automation",
    short: "EHR",
    client: "eClinicalWorks",
    year: "2025",
    role: "API integration",
    tagline: "Turning a closed, UI-only EHR into a programmable API.",
    summary:
      "The platform had no usable booking API, so creating patients and scheduling appointments meant working through its screens. I studied the web app’s own requests, worked out their undocumented format, and built an API wrapper that does both jobs without a browser.",
    points: [
      "Exposed patient creation and appointment scheduling as programmatic calls, with no UI steps.",
      "Built a custom API wrapper that handles authentication and session state.",
      "Rebuilt request and response handling outside the browser for endpoints that had no documentation.",
    ],
    metric: { value: "0", label: "UI steps to book an appointment" },
    stack: ["Traffic analysis", "API wrapper", "Session handling", "Node.js"],
  },
  {
    id: "ecommerce",
    title: "E-commerce Automation",
    short: "Checkout",
    client: "Myntra · Flipkart",
    year: "2023",
    role: "Automation suite",
    tagline: "A request-driven checkout engine for flash-sale retail.",
    summary:
      "An operations suite for high-volume retail: restock and price monitors, bulk checkout that fires the moment items drop, and one central order dashboard. The engine sends requests directly instead of driving browsers.",
    points: [
      "Under 2s per order at 500+ concurrency from a request-driven checkout engine.",
      "Ran restock and price monitors that trigger checkout the instant stock appears.",
      "Managed every order from a central dashboard on GCP Cloud Run.",
    ],
    metric: { value: "<2s", label: "per order at 500+ concurrency" },
    stack: ["GCP Cloud Run", "Request engine", "Monitors", "Dashboard"],
  },
  {
    id: "ticketing",
    title: "High-Concurrency Ticketing",
    short: "Ticketing",
    client: "BookMyShow",
    year: "2023",
    role: "RPA and concurrency",
    tagline: "Fifty browser sessions, one controller.",
    summary:
      "Events like Coldplay and the Cricket World Cup bring over a million users into one online queue in the same second. I built an RPA system that runs 50 parallel sessions through that spike, launched from one controller and watched live from one monitor.",
    points: [
      "Ran 50 concurrent Firefox sessions with isolated profiles from a single controller.",
      "Tuned request timing for on-sale moments with 1M+ users arriving at once.",
      "Tracked live queue progression and seat availability across all sessions from one monitor.",
    ],
    metric: { value: "50", label: "parallel sessions, one controller" },
    stack: ["RPA", "Firefox", "Concurrency", "Monitoring"],
  },
  {
    id: "copytrading",
    title: "Real-Time Copy Trading",
    short: "Copy Trading",
    client: "Solana + EVM",
    year: "2024",
    role: "On-chain, low latency",
    tagline: "Mirroring on-chain trades by the next block.",
    summary:
      "A copy-trading engine across Solana and EVM chains. It watches target wallets over RPC, decodes swap transactions as they land, and mirrors them across several copier wallets with per-wallet allocation, fast enough to land within the next block.",
    points: [
      "Monitored live on-chain activity across Solana and EVM through RPC nodes.",
      "Decoded swap input data to reconstruct what each target trade meant to do.",
      "Mapped many wallets to many copiers with configurable per-wallet allocation.",
    ],
    metric: { value: "+1", label: "block: trades mirrored by the next one" },
    stack: ["Solana", "EVM", "RPC nodes", "Swap decoding"],
  },
];

export const CAPABILITIES = [
  {
    id: "product",
    title: "Product engineering",
    body: "End-to-end features across web and mobile, from architecture and data modelling to the last bug fix before release.",
  },
  {
    id: "automation",
    title: "Automation and RPA",
    body: "High-concurrency systems that watch live state and act in real time, and stay steady under hundreds of parallel sessions.",
  },
  {
    id: "reverse",
    title: "Reverse engineering",
    body: "Traffic analysis, payload decoding and protocol reconstruction. Integrations where the only documentation is the wire.",
  },
  {
    id: "llm",
    title: "LLM and agentic systems",
    body: "Workflows that run LLMs against real data and return something useful: text, charts and structured responses.",
  },
] as const;

export const SKILLS: SkillGroup[] = [
  {
    id: "frontend",
    title: "Frontend",
    items: ["TypeScript", "JavaScript", "React", "Next.js", "Tailwind CSS", "React Native (Expo)", "Flutter"],
  },
  {
    id: "backend",
    title: "Backend",
    items: ["Node.js", "Express.js", "Python", "PHP", "REST APIs", "WebSockets", "JWT / OAuth"],
  },
  { id: "data", title: "Data", items: ["PostgreSQL", "MySQL", "MongoDB", "BigQuery"] },
  {
    id: "cloud",
    title: "Cloud & DevOps",
    items: ["GCP", "AWS", "Azure", "Docker", "Kubernetes", "Lambda", "Cloud Run", "CI/CD", "Linux"],
  },
  {
    id: "ai",
    title: "AI & Integrations",
    items: [
      "Gemini",
      "Dify",
      "Webhooks",
      "API reverse engineering",
      "Android reverse engineering",
      "Burp",
      "Frida",
    ],
  },
];

export const EDUCATION = {
  school: "IPS Academy",
  degree: "B.Tech, Computer Science",
  place: "Indore, India",
  years: "2023 – 2027",
} as const;

/** The strongest true numbers, for headline moments. Never invent others. */
export const HEADLINE_METRICS: Metric[] = [
  { value: "3+", label: "years shipping web and mobile products" },
  { value: "2×", label: "founding engineer" },
  { value: "6,000+", label: "registrations on Akin" },
  { value: "9,000+", label: "users on Delivo" },
  { value: "100k+", label: "shipments on Delivo" },
  { value: "<2s", label: "per order at 500+ concurrency" },
  { value: "50", label: "parallel browser sessions, one controller" },
];

export const role = (id: Role["id"]): Role => ROLES.find((r) => r.id === id)!;
export const project = (id: ProjectId): Project => PROJECTS.find((p) => p.id === id)!;
