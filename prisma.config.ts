// Load env vars from .env.local first (takes precedence), then .env
import { config } from "dotenv";
config({ path: ".env.local" });
config({ path: ".env" }); // fallback for unset vars

import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: process.env.DATABASE_URL,
  },
});
