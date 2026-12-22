import { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";

import {
  CreateDeviceSchema,
  GetDevicesQuerySchema,
  DeviceIdParamsSchema,
  DeviceCodeParamsSchema,
  DeviceResponseSchema,
  DeviceListResponseSchema,
  ApiErrorSchema,
} from "./Devices.schema.js";

export const deviceRegistry = new OpenAPIRegistry();

// --------------------------------
// GET /api/devices
// --------------------------------

deviceRegistry.registerPath({
  method: "get",
  path: "/api/devices",

  tags: ["Devices"],

  summary: "Get all registered devices",

  operationId: "getAllDevices",

  request: {
    query: GetDevicesQuerySchema,
  },

  responses: {
    200: {
      description: "Devices retrieved successfully",
      content: {
        "application/json": {
          schema: DeviceListResponseSchema,
        },
      },
    },

    400: {
      description: "Invalid pagination parameters",
      content: {
        "application/json": {
          schema: ApiErrorSchema,
        },
      },
    },

    500: {
      description: "Internal server error",
    },
  },
});

// --------------------------------
// POST /api/devices
// --------------------------------

deviceRegistry.registerPath({
  method: "post",
  path: "/api/devices",

  tags: ["Devices"],

  summary: "Register a new device",

  operationId: "createDevice",

  request: {
    body: {
      required: true,
      content: {
        "application/json": {
          schema: CreateDeviceSchema,
        },
      },
    },
  },

  responses: {
    201: {
      description: "Device registered successfully",
      content: {
        "application/json": {
          schema: DeviceResponseSchema,
        },
      },
    },

    400: {
      description: "Invalid request",
      content: {
        "application/json": {
          schema: ApiErrorSchema,
        },
      },
    },

    409: {
      description: "Device code already registered",
      content: {
        "application/json": {
          schema: ApiErrorSchema,
        },
      },
    },
  },
});

// --------------------------------
// GET /api/devices/code/{deviceCode}
// --------------------------------

deviceRegistry.registerPath({
  method: "get",
  path: "/api/devices/code/{deviceCode}",

  tags: ["Devices"],

  summary: "Get device by code",

  operationId: "getDeviceByCode",

  request: {
    params: DeviceCodeParamsSchema,
  },

  responses: {
    200: {
      description: "Device retrieved successfully",
      content: {
        "application/json": {
          schema: DeviceResponseSchema,
        },
      },
    },

    404: {
      description: "Device not found",
      content: {
        "application/json": {
          schema: ApiErrorSchema,
        },
      },
    },
  },
});

// --------------------------------
// GET /api/devices/{id}
// --------------------------------

deviceRegistry.registerPath({
  method: "get",
  path: "/api/devices/{id}",

  tags: ["Devices"],

  summary: "Get device by ID",

  operationId: "getDeviceById",

  request: {
    params: DeviceIdParamsSchema,
  },

  responses: {
    200: {
      description: "Device retrieved successfully",
      content: {
        "application/json": {
          schema: DeviceResponseSchema,
        },
      },
    },

    400: {
      description: "Invalid device ID",
      content: {
        "application/json": {
          schema: ApiErrorSchema,
        },
      },
    },

    404: {
      description: "Device not found",
      content: {
        "application/json": {
          schema: ApiErrorSchema,
        },
      },
    },
  },
});
