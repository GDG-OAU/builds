import { defineConfig } from "drizzle-kit";

/** Only generates SQL. Wrangler applies it: `pnpm db:migrate:local` or `pnpm db:migrate:remote`. */
export default defineConfig({
  dialect: "sqlite",
  schema: "./src/server/db/schema.ts",
  out: "./drizzle",
});
