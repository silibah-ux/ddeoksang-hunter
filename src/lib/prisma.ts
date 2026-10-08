/**
 * Prisma Client singleton for OutlierScope.
 *
 * If DATABASE_URL is missing we throw — this file must only be imported from
 * server-side code paths that require DB access (e.g. /api/cron/collect).
 *
 * The client is created lazily inside getPrisma() rather than at module scope,
 * so it must be cached on globalThis in every environment. Caching only in
 * development would create a new client (and connection pool) per call in
 * production, exhausting the database's connections.
 */

import type { PrismaClient as PrismaClientType } from "@prisma/client";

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
    const client = new PrismaClient();
    globalForPrisma.prisma = client;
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
