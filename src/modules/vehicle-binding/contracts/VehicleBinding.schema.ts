import { z } from "zod";

export const VehicleBindingIdSchema = z.string().uuid();
export const ExternalVehicleIdSchema = z.string().min(1).max(150);

export const CreateVehicleBindingSchema = z.object({
  deviceId: VehicleBindingIdSchema,
  externalVehicleId: ExternalVehicleIdSchema,
});

export const VehicleBindingResponseSchema = z.object({
  id: VehicleBindingIdSchema,
  deviceId: VehicleBindingIdSchema,
  externalVehicleId: ExternalVehicleIdSchema,
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const VehicleBindingListResponseSchema = z.array(VehicleBindingResponseSchema);
export const VehicleBindingDeviceParamsSchema = z.object({ deviceId: VehicleBindingIdSchema });
export const VehicleBindingApiErrorSchema = z.object({ error: z.string() });
