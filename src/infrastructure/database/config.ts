import "dotenv/config";

export const databaseUrl = process.env.DATABASE_URL ?? "file:./dev.db";
