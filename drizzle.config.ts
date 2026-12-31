import { defineConfig } from "drizzle-kit";
import dotenv from "dotenv";

dotenv.config();

export default defineConfig({
  dialect: "mysql",
  schema: "./src/server/db/schema/index.ts",
  out: "./src/server/db/migrations",
  dbCredentials: {
    url: process.env.DATABASE_URL || "mysql://tripbone:tripbone_dev_pass@127.0.0.1:3306/tripbone_dev",
  },
  strict: true,
  verbose: true,
});
