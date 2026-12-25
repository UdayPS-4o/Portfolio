// Job link codes (/k7m4): 4 characters, no look-alikes, a digit in one of the four places.
const C = "[a-hjkmnp-z2-9]";
const JOB_CODE = [0, 1, 2, 3].map((i) => C.repeat(i) + "[2-9]" + C.repeat(3 - i)).join("|");

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  output: "standalone",
  // Pin the tracing root to this app (a stray lockfile elsewhere otherwise
  // makes Next infer the wrong workspace root).
  outputFileTracingRoot: import.meta.dirname,
  // afterFiles: every real page and public file is matched first, so a code can never hide one.
  async rewrites() {
    return { afterFiles: [{ source: `/:code(${JOB_CODE})`, destination: "/go/:code" }] };
  },
};

export default nextConfig;
