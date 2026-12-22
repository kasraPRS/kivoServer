const uuidPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function parseUuid(value: unknown): string | null {
  return typeof value === "string" && uuidPattern.test(value.trim()) ? value.trim() : null;
}

export function parsePagination({ skip = "0", take = "50" }: Record<string, unknown>) {
  const offset = typeof skip === "string" && /^\d+$/.test(skip) ? Number(skip) : NaN;
  const limit = typeof take === "string" && /^\d+$/.test(take) ? Number(take) : NaN;

  if (!Number.isSafeInteger(offset) || !Number.isInteger(limit) || limit < 1 || limit > 100) {
    return null;
  }

  return { skip: offset, take: limit };
}
