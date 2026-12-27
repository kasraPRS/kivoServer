import { db } from "./db.js";
import { configureMissions } from "./modules/missions/missions.module.js";
import express, { type ErrorRequestHandler } from "express";
import { deviceRouter } from "./modules/devices/devices.module.js";
import { configurationRouter } from "./modules/configurations/configurations.module.js";
import { vehicleBindingModule } from "./modules/vehicle-binding/vehicle-binding.module.js";
import swaggerUi from "swagger-ui-express";
import { openApiDocument } from "./configuration/swagger.js";
import type { Express } from "express";

const app = express();

const port = Number(process.env.PORT ?? process.env.APP_PORT ?? 3000);
const host = process.env.APP_HOST || "0.0.0.0";

app.use((req, res, next) => {
  const startTime = Date.now();

  console.log("\n========== INCOMING REQUEST ==========");
  console.log("Method:", req.method);
  console.log("URL:", req.originalUrl);
  console.log("Headers:", req.headers);
  console.log("======================================");

  res.on("finish", () => {
    console.log("\n========== API RESPONSE ==============");
    console.log("Method:", req.method);
    console.log("URL:", req.originalUrl);
    console.log("Status:", res.statusCode);
    console.log("Duration:", `${Date.now() - startTime}ms`);
    console.log("======================================\n");
  });

  next();
});

app.use(express.json());

// Register Swagger
setupSwagger(app);

// Register API routes
app.use("/api/devices", deviceRouter);
app.use("/api/devices/:deviceId/configurations", configurationRouter);
vehicleBindingModule(app, db);

// Application shutdown controller
const shutdown = new AbortController();

// Start Mission module and retain consumer lifecycle.
const missionConsumer = configureMissions(app, db, shutdown.signal);

const handleError: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  if (error.type === "entity.parse.failed") {
    res.status(400).json({
      error: "VALIDATION_ERROR",
      message: "Invalid JSON body.",
    });
    return;
  }

  if (error.type === "entity.too.large") {
    res.status(413).json({
      error: "PAYLOAD_TOO_LARGE",
      message: "Request body is too large.",
    });
    return;
  }

  console.error("Request failed", error);

  res.status(500).json({
    error: "INTERNAL_ERROR",
    message: "Internal server error.",
  });
};

app.use(handleError);

// Start HTTP server
const server = app.listen(port, host, () => {
  console.log(`KIVO API running on ${host}:${port}`);
  console.log(`Swagger UI: http://localhost:${port}/api-docs`);
});

let stopping = false;

async function gracefulShutdown(signal: string): Promise<void> {
  if (stopping) return;

  stopping = true;

  console.info(`Received ${signal}. Starting graceful shutdown...`);

  // Stop background consumers.
  shutdown.abort();

  // Stop accepting new HTTP requests.
  const serverClosed = new Promise<void>((resolve, reject) => {
    server.close((error) => {
      if (error) reject(error);
      else resolve();
    });
  });

  try {
    // Wait for HTTP server and consumer lifecycle.
    await Promise.all([serverClosed, missionConsumer ?? Promise.resolve()]);
  } catch (error) {
    console.error("Application shutdown failed", error);
  } finally {
    // Close database after background tasks.
    await db.close();
    console.info("KIVO shutdown completed.");
  }
}

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {
    void gracefulShutdown(signal).catch((error) => {
      console.error("Fatal shutdown error", error);
      process.exitCode = 1;
    });
  });
}

export default app;

/**
 * Configure Swagger UI and OpenAPI JSON endpoint.
 */
function setupSwagger(app: Express): void {
  app.get("/api-docs.json", (_req, res) => {
    res.json(openApiDocument);
  });

  app.use(
    "/api-docs",
    swaggerUi.serve,
    swaggerUi.setup(openApiDocument, {
      explorer: true,
      customSiteTitle: "KIVO API Documentation",
    }),
  );
}
