import { z } from "zod";

// ---------------------------------------------
// Shared parameters
// ---------------------------------------------

export const ConfigurationDeviceIdSchema = z.object({
  deviceId: z.string().uuid(),
});

export const ConfigurationIdSchema = z.object({
  configurationId: z.string().uuid(),
});

export const ConfigurationPaginationSchema = z.object({
  skip: z.coerce.number().int().min(0).default(0),
  take: z.coerce.number().int().min(1).max(100).default(50),
});

// ---------------------------------------------
// Configuration settings
// ---------------------------------------------

export const ConfigurationSettingsSchema = z.object({
  connectivity: z.object({
    wifi: z.object({
      ssid: z.string().min(1).max(100),
      passwordSecretId: z.string().uuid(),
    }),

    mqtt: z.object({
      host: z.string().min(1).max(255),
      port: z.number().int().min(1).max(65535),
      useTls: z.boolean(),
    }),
  }),
});

// ---------------------------------------------
// Request schemas
// ---------------------------------------------

export const CreateConfigurationSchema = ConfigurationSettingsSchema.extend({
  version: z.number().int().min(1).max(2147483647),
});

export const UpdateConfigurationSchema = ConfigurationSettingsSchema;

// ---------------------------------------------
// TypeScript types
// ---------------------------------------------

export type ConfigurationDeviceId = z.infer<typeof ConfigurationDeviceIdSchema>;

export type ConfigurationId = z.infer<typeof ConfigurationIdSchema>;

export type ConfigurationSettings = z.infer<typeof ConfigurationSettingsSchema>;

export type CreateConfigurationRequest = z.infer<
  typeof CreateConfigurationSchema
>;

export type UpdateConfigurationRequest = z.infer<
  typeof UpdateConfigurationSchema
>;

export type ConfigurationPagination = z.infer<
  typeof ConfigurationPaginationSchema
>;
