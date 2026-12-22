import "dotenv/config";
import postgres from "@prisma/orm-postgres/runtime";
import { contractFromJson } from "@prisma/orm-postgres/static";
import type { Contract } from "./prisma/contract.d.js";
import contractJson from "./prisma/contract.json" with { type: "json" };

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error("DATABASE_URL is required.");
}

export const db = postgres({
  contract: contractFromJson<Contract>(contractJson),
  url,
});
