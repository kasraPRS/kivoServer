import type { db } from "../../../db.js";

export type Database = typeof db;
type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

export function lockTenantIntegration(tx: Transaction, ingressKey: string) {
  return tx.orm.public.TenantIntegration.where({ ingressKey, enabled: true }).forUpdate().first();
}
