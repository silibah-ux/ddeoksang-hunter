/**
 * Prisma Client singleton for OutlierScope.
 *
 * Prisma 7 requires a driver adapter (e.g. @prisma/adapter-pg) but for Phase 2
 * we use direct `postgresql` adapter via the generated client. If DATABASE_URL
 * is missing we throw — this file must only be imported from server-side code
 * paths that require DB access (e.g. /api/cron/collect).
 */

import type { PrismaClient as PrismaClientType } from "@prisma/client";

// Global singleton to avoid creating multiple clients during hot-reload
const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClientType;
};

export function getPrisma(): PrismaClientType {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not configured");
  }

  if (globalForPrisma.prisma) return globalForPrisma.prisma;

  try {
    // Dynamic require to avoid build-time crash if client isn't generated yet.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { PrismaClient } = require("@prisma/client");
    const client = new PrismaClient({
      datasourceUrl: process.env.DATABASE_URL,
    });
    if (process.env.NODE_ENV !== "production") {
      globalForPrisma.prisma = client;
    }
    return client;
  } catch (err) {
    throw new Error(
      `Prisma client not available. Run: npx prisma generate (${
        err instanceof Error ? err.message : String(err)
      })`
    );
  }
}

/** Convert BigInt fields to Number for JSON serialization */
export function serializeBigInt<T>(obj: T): T {
  return JSON.parse(
    JSON.stringify(obj, (_key, value) =>
      typeof value === "bigint" ? Number(value) : value
    )
  );
}
