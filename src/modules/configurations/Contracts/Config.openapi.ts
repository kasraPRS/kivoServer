import { z } from "zod";
import {
  extendZodWithOpenApi,
  OpenAPIRegistry,
} from "@asteasolutions/zod-to-openapi";

import {
  ConfigurationDeviceIdSchema,
  ConfigurationIdSchema,
  ConfigurationPaginationSchema,
  ConfigurationSettingsSchema,
  CreateConfigurationSchema,
  UpdateConfigurationSchema,
} from "./Config.schema.js";

extendZodWithOpenApi(z);

export const configurationRegistry = new OpenAPIRegistry();

// ---------------------------------------------
// Components
// ---------------------------------------------

configurationRegistry.register(
  "ConfigurationSettings",
  ConfigurationSettingsSchema,
);

configurationRegistry.register(
  "CreateConfigurationRequest",
  CreateConfigurationSchema,
);

configurationRegistry.register(
  "UpdateConfigurationRequest",
  UpdateConfigurationSchema,
);

// ---------------------------------------------
// GET /api/devices/{deviceId}/configurations
// ---------------------------------------------

configurationRegistry.registerPath({
  method: "get",
  path: "/api/devices/{deviceId}/configurations",
  tags: ["Configurations"],
  summary: "List device configurations by descending version",

  request: {
    params: ConfigurationDeviceIdSchema,
    query: ConfigurationPaginationSchema,
  },

  responses: {
    200: {
      description: "Configuration page",
    },
    400: {
      description: "Invalid ID or pagination",
    },
    404: {
      description: "Device not found",
    },
  },
});

// ---------------------------------------------
// POST /api/devices/{deviceId}/configurations
// ---------------------------------------------

configurationRegistry.registerPath({
  method: "post",
  path: "/api/devices/{deviceId}/configurations",
  tags: ["Configurations"],
  summary: "Create a configuration version",

  request: {
    params: ConfigurationDeviceIdSchema,
    body: {
      content: {
        "application/json": {
          schema: CreateConfigurationSchema,
        },
      },
    },
  },

  responses: {
    201: {
      description: "Configuration created",
    },
    400: {
      description: "Invalid request",
    },
    404: {
      description: "Device not found",
    },
    409: {
      description: "Version already exists",
    },
    422: {
      description: "Wi-Fi password secret not found",
    },
  },
});

// ---------------------------------------------
// GET /api/devices/{deviceId}/configurations/{configurationId}
// ---------------------------------------------

configurationRegistry.registerPath({
  method: "get",
  path: "/api/devices/{deviceId}/configurations/{configurationId}",
  tags: ["Configurations"],
  summary: "Get a device configuration",

  request: {
    params: ConfigurationDeviceIdSchema.merge(ConfigurationIdSchema),
  },

  responses: {
    200: {
      description: "Configuration found",
    },
    400: {
      description: "Invalid ID",
    },
    404: {
      description: "Configuration not found for this device",
    },
  },
});

// ---------------------------------------------
// PUT /api/devices/{deviceId}/configurations/{configurationId}
// ---------------------------------------------

configurationRegistry.registerPath({
  method: "put",
  path: "/api/devices/{deviceId}/configurations/{configurationId}",
  tags: ["Configurations"],
  summary: "Replace connectivity settings of an undeployed version",

  request: {
    params: ConfigurationDeviceIdSchema.merge(ConfigurationIdSchema),
    body: {
      content: {
        "application/json": {
          schema: UpdateConfigurationSchema,
        },
      },
    },
  },

  responses: {
    200: {
      description: "Configuration updated",
    },
    400: {
      description: "Invalid request",
    },
    404: {
      description: "Configuration not found for this device",
    },
    409: {
      description: "Configuration is referenced by a deployment",
    },
    422: {
      description: "Wi-Fi password secret not found",
    },
  },
});

// ---------------------------------------------
// DELETE /api/devices/{deviceId}/configurations/{configurationId}
// ---------------------------------------------

configurationRegistry.registerPath({
  method: "delete",
  path: "/api/devices/{deviceId}/configurations/{configurationId}",
  tags: ["Configurations"],
  summary: "Delete an undeployed configuration",

  request: {
    params: ConfigurationDeviceIdSchema.merge(ConfigurationIdSchema),
  },

  responses: {
    204: {
      description: "Configuration deleted",
    },
    400: {
      description: "Invalid ID",
    },
    404: {
      description: "Configuration not found for this device",
    },
    409: {
      description: "Configuration is referenced by a deployment",
    },
  },
});
