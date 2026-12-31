import { defineConfig } from "drizzle-kit";
import dotenv from "dotenv";

dotenv.config();

function normalizeMysqlUrl(rawUrl: string): string {
  try {
    const u = new URL(rawUrl);
    const isLocalOrDocker = ["mysql", "127.0.0.1", "localhost"].includes(u.hostname);
    if (isLocalOrDocker && !u.searchParams.has("ssl") && !u.searchParams.has("allowPublicKeyRetrieval")) {
      u.searchParams.set("allowPublicKeyRetrieval", "true");
    }
    return u.toString();
  } catch {
    return rawUrl;
  }
}

export default defineConfig({
  dialect: "mysql",
  schema: "./src/server/db/schema/index.ts",
  out: "./src/server/db/migrations",
  dbCredentials: {
    url: normalizeMysqlUrl(
      process.env.DATABASE_URL || "mysql://tripbone:tripbone_dev_pass@127.0.0.1:3306/tripbone_dev"
    ),
  },
  strict: true,
  verbose: true,
});
