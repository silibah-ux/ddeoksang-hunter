// Prisma client - only available when DATABASE_URL is configured
// and `npx prisma generate` has been run.
// In MVP mock mode, this module is not used.

let prisma: unknown = null;

export function getPrisma() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not configured");
  }

  if (!prisma) {
    // Dynamic import to avoid build errors when Prisma client isn't generated
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { PrismaClient } = require("@prisma/client");
      prisma = new PrismaClient();
    } catch {
      throw new Error(
        "Prisma client not generated. Run: npx prisma generate"
      );
    }
  }

  return prisma;
}

/** Convert BigInt fields to Number for JSON serialization */
export function serializeBigInt<T>(obj: T): T {
  return JSON.parse(
    JSON.stringify(obj, (_key, value) =>
      typeof value === "bigint" ? Number(value) : value
    )
  );
}
