import type { Express } from "express";
import type { db } from "../../db.js";
import { Db } from "@prisma/orm-postgres/builder";
export function vihecleBingingModule(app: Express, database: typeof db) {}
