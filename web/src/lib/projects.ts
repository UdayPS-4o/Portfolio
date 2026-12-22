export type Project = {
  title: string;
  client?: string;
  year: string;
  role: string;
  image?: string;
  tagline?: string;
  desc: string; // may contain <strong> highlights
  bullets?: string[];
  highlight: string;
  stack: string[];
};

/* ---------------------------------------------------------
   EDIT HERE TO ADD / CHANGE PROJECTS
   Drop screenshots into public/assets/ and set `image`.
   Leave `image` empty for a clean gradient panel.
   `desc` accepts <strong>…</strong> to highlight key terms.
   --------------------------------------------------------- */
export const PROJECTS: Project[] = [
  {
    title: "EHR Automation",
    client: "eClinicalWorks",
    year: "2025",
    role: "API Integration",
    image: "/assets/project-ehr.svg",
    tagline: "Turning a closed, UI-only EHR into a programmable API.",
    desc: "eClinicalWorks had <strong>no usable booking API</strong>, so creating patients and scheduling appointments meant working through its screens. I studied the <strong>web app's own requests</strong>, worked out their undocumented format, and built an <strong>API wrapper</strong> that handles both jobs without a browser in sight.",
    bullets: [
      "Worked out the web app’s undocumented request format by analysing its network traffic.",
      "Built a clean API wrapper that speaks the platform’s native protocol, with no browser and no UI scripting.",
      "Exposed programmatic patient creation and appointment scheduling as a headless integration layer.",
    ],
    highlight: "UI-free patient creation and scheduling",
    stack: ["Traffic Analysis", "API Wrapper", "Scheduling", "Node.js"],
  },
  {
    title: "High-Concurrency Ticketing",
    client: "BookMyShow",
    year: "2023",
    role: "RPA / Concurrency",
    image: "/assets/project-bms.svg",
    tagline: "Fifty browser sessions, one controller.",
    desc: "Events like <strong>Coldplay</strong> and the <strong>Cricket World Cup</strong> bring over <strong>a million users</strong> into one online queue in the same second. I built an <strong>RPA</strong> system that runs <strong>50 parallel sessions</strong> through that spike — launched from a single controller and watched live from one central monitor.",
    bullets: [
      "Ran 50 concurrent Firefox sessions with isolated profiles from a single controller.",
      "Tuned request timing for on-sale moments with 1M+ users arriving at once.",
      "Tracked live queue progression and seat availability across all sessions from one central monitor.",
    ],
    highlight: "50 parallel browser sessions from one controller",
    stack: ["RPA", "Firefox", "Concurrency", "Monitoring"],
  },
  {
    title: "E-commerce Automation",
    client: "Myntra · Flipkart",
    year: "2023",
    role: "Automation Suite",
    image: "/assets/project-ecom.svg",
    tagline: "An automation factory for flash-sale retail.",
    desc: "A full operations suite for high-volume retail on Myntra and Flipkart — real-time stock monitors, bulk checkouts firing the instant items dropped, and a central order dashboard. The executor was <strong>request-driven</strong>, not browser-based, holding <strong>~2s COD latency</strong> even at <strong>500+ concurrency</strong>, all serverless on <strong>GCP Cloud Run</strong>.",
    bullets: [
      "Built a central dashboard for managing orders.",
      "Ran restock and price monitors that triggered an instant, request-driven bulk checkout near two seconds.",
      "Automated card payments through a companion app to cut manual steps.",
      "Deployed on GCP Cloud Run to scale elastically with demand spikes.",
    ],
    highlight: "Roughly 2s bulk checkout at 500+ concurrency",
    stack: ["GCP Cloud Run", "Request Engine", "Dashboard", "Monitoring"],
  },
  {
    title: "Real-Time Copy Trading Bot",
    client: "Solana + EVM",
    year: "2024",
    role: "On-chain / Low-latency",
    image: "/assets/project-trading.svg",
    tagline: "Mirroring on-chain trades inside a single block.",
    desc: "A real-time copy-trading engine across <strong>Solana</strong> and <strong>EVM chains</strong> — Ethereum, Base, and beyond. It watches target wallets over RPC, decodes swap transactions the moment they land, and mirrors them across multiple copier wallets with per-wallet allocation, fast enough to land <strong>within the next block</strong>.",
    bullets: [
      "Monitored live on-chain activity across Solana and EVM through RPC nodes.",
      "Decoded swap input data to reconstruct each target trade’s exact intent.",
      "Mapped many wallets to many copiers with configurable per-wallet allocation.",
      "Executed inside the next block to keep slippage close to the source trade.",
    ],
    highlight: "Trade mirroring within the next block",
    stack: ["Solana", "EVM", "RPC Nodes", "Swap Decoding", "Web3"],
  },
];
