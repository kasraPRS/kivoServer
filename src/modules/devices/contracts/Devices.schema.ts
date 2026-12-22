import { z } from "zod";

// --------------------------------
// Common Schemas
// --------------------------------

export const DeviceIdSchema = z.string().uuid();

export const DeviceCodeSchema = z.string().min(1).max(100);

// --------------------------------
// Request Schemas
// --------------------------------

export const CreateDeviceSchema = z.object({
  deviceCode: DeviceCodeSchema,

  name: z.string().max(150).optional(),
});

export const GetDevicesQuerySchema = z.object({
  skip: z.coerce.number().int().min(0).default(0),

  take: z.coerce.number().int().min(1).max(100).default(50),
});

export const DeviceIdParamsSchema = z.object({
  id: DeviceIdSchema,
});

export const DeviceCodeParamsSchema = z.object({
  deviceCode: DeviceCodeSchema,
});

// --------------------------------
// Response Schemas
// --------------------------------

export const DeviceResponseSchema = z.object({
  id: DeviceIdSchema,
  deviceCode: DeviceCodeSchema,
  name: z.string().nullable(),
  status: z.string(),
  createdAt: z.string().datetime(),
});

export const DeviceListResponseSchema = z.array(DeviceResponseSchema);

export const ApiErrorSchema = z.object({
  error: z.string(),
});

// --------------------------------
// TypeScript Types
// --------------------------------

export type CreateDeviceRequest = z.infer<typeof CreateDeviceSchema>;

export type GetDevicesQuery = z.infer<typeof GetDevicesQuerySchema>;

export type DeviceResponse = z.infer<typeof DeviceResponseSchema>;
