import { applyD1Migrations, env } from "cloudflare:test";

// Runs before each test file, so every file starts with the real schema from drizzle/.
await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);
