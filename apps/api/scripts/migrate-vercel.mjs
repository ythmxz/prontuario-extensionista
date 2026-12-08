import { execSync } from "node:child_process";

const hasDbUrl = Boolean(
  process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.PRISMA_DATABASE_URL ||
    process.env.DATABASE_URL_POOLED,
);

if (process.env.VERCEL && hasDbUrl) {
  console.log("Running prisma migrate deploy on Vercel...");
  execSync("pnpm exec prisma migrate deploy", { stdio: "inherit" });
}
