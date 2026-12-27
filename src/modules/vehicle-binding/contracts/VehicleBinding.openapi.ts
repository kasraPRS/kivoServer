import { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";
import {
  CreateVehicleBindingSchema,
  VehicleBindingApiErrorSchema,
  VehicleBindingDeviceParamsSchema,
  VehicleBindingListResponseSchema,
  VehicleBindingResponseSchema,
} from "./VehicleBinding.schema.js";

export const vehicleBindingRegistry = new OpenAPIRegistry();

vehicleBindingRegistry.registerPath({
  method: "post",
  path: "/api/vehicle-bindings",
  tags: ["Vehicle Bindings"],
  summary: "Bind a device to an external vehicle",
  operationId: "createVehicleBinding",
  request: { body: { required: true, content: { "application/json": { schema: CreateVehicleBindingSchema } } } },
  responses: {
    201: { description: "Vehicle binding created", content: { "application/json": { schema: VehicleBindingResponseSchema } } },
    400: { description: "Invalid request", content: { "application/json": { schema: VehicleBindingApiErrorSchema } } },
    404: { description: "Device not found", content: { "application/json": { schema: VehicleBindingApiErrorSchema } } },
    409: { description: "Binding already exists", content: { "application/json": { schema: VehicleBindingApiErrorSchema } } },
  },
});

vehicleBindingRegistry.registerPath({
  method: "get",
  path: "/api/vehicle-bindings",
  tags: ["Vehicle Bindings"],
  summary: "List vehicle bindings",
  operationId: "listVehicleBindings",
  responses: { 200: { description: "Vehicle bindings retrieved", content: { "application/json": { schema: VehicleBindingListResponseSchema } } } },
});

vehicleBindingRegistry.registerPath({
  method: "get",
  path: "/api/vehicle-bindings/{deviceId}",
  tags: ["Vehicle Bindings"],
  summary: "Get a vehicle binding by device ID",
  operationId: "getVehicleBindingByDeviceId",
  request: { params: VehicleBindingDeviceParamsSchema },
  responses: {
    200: { description: "Vehicle binding retrieved", content: { "application/json": { schema: VehicleBindingResponseSchema } } },
    404: { description: "Binding not found", content: { "application/json": { schema: VehicleBindingApiErrorSchema } } },
  },
});
