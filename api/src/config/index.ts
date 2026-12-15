import "dotenv/config";
import path from "node:path";

export const config = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: parseInt(process.env.PORT || "4000", 10),
  host: process.env.HOST || "0.0.0.0",

  // SQLite file — mounted to a Docker volume in production (see docker-compose.yml)
  dbPath: process.env.DB_PATH || path.resolve(process.cwd(), "data", "portfolio.db"),

  // CORS origin for the REST API — supports comma-separated list of origins
  corsOrigin: process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(",").map((s) => s.trim())
    : "*",

  // Optional bearer token to protect the /api/stats admin endpoint
  adminToken: process.env.ADMIN_TOKEN || "",

  // Admin panel user and password
  adminUser: process.env.ADMIN_USER || "",
  adminPass: process.env.ADMIN_PASS || "",

  // IP geolocation (ip-api.com, free tier). Set GEO_ENABLED=false to disable.
  geoEnabled: process.env.GEO_ENABLED !== "false",

  // NeetCode DSA tracker. The credential itself is set from /admin (stored in SQLite),
  // these are only endpoints/tuning. baseUrl / tokenUrl are overridable so tests can
  // point at a local mock.
  neetcode: {
    baseUrl: (process.env.NEETCODE_BASE_URL || "https://neetcode.io").replace(/\/+$/, ""),
    // Public Firebase web API key (it ships in NeetCode's own JS bundle).
    firebaseApiKey: process.env.NEETCODE_FIREBASE_API_KEY || "AIzaSyD4emZpWF1MIsu6Z8O6yaMMcPxJ2Z38L8g",
    tokenUrl: process.env.NEETCODE_TOKEN_URL || "https://securetoken.googleapis.com/v1/token",
    syncIntervalMin: Math.max(1, parseInt(process.env.DSA_SYNC_INTERVAL_MIN || "10", 10)),
    syncEnabled: process.env.DSA_SYNC_ENABLED !== "false",
  },

  wsPath: process.env.WS_PATH || "/ws",
  chatHistoryLimit: parseInt(process.env.CHAT_HISTORY_LIMIT || "40", 10),
} as const;

export const isProd = config.nodeEnv === "production";
