import { setTimeout as pause } from "node:timers/promises";
import amqp, {
  type ConfirmChannel,
  type ConsumeMessage,
  type Options,
} from "amqplib";
import type { MissionIngestion } from "../application/MissionIngestion.js";
import {
  ICSCORE_EXCHANGE,
  ICSCORE_ROUTING_KEY,
  InvalidMissionMessage,
  MAX_MISSION_BYTES,
  parseIcscoreMission,
} from "./IcscoreMissionMessage.js";

interface IngressConfig {
  readonly queue: string;
  readonly deadLetterQueue: string;
  readonly connection: Options.Connect;
}

export function readMissionIngress(
  env: NodeJS.ProcessEnv,
): IngressConfig | undefined {
  const queue = env.KIVO_MISSION_INGRESS_QUEUE;
  // This queue-specific attestation is set only after reviewing the broker ACLs and bindings.
  if (!queue || env.KIVO_VERIFIED_MISSION_INGRESS_QUEUE !== queue) return;
  const deadLetterQueue = env.KIVO_MISSION_DLQ;
  const {
    RABBITMQ_HOST,
    RABBITMQ_PORT,
    RABBITMQ_USERNAME,
    RABBITMQ_PASSWORD,
    RABBITMQ_VHOST,
  } = env;
  const port = Number(RABBITMQ_PORT);
  if (
    !deadLetterQueue ||
    queue === deadLetterQueue ||
    queue.length > 150 ||
    deadLetterQueue.length > 150 ||
    !RABBITMQ_HOST ||
    !RABBITMQ_USERNAME ||
    !RABBITMQ_PASSWORD ||
    !RABBITMQ_VHOST ||
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535
  ) {
    throw new Error("Incomplete verified mission ingress configuration.");
  }
  return {
    queue,
    deadLetterQueue,
    connection: {
      protocol: "amqp",
      hostname: RABBITMQ_HOST,
      port,
      username: RABBITMQ_USERNAME,
      password: RABBITMQ_PASSWORD,
      vhost: RABBITMQ_VHOST,
      heartbeat: 20,
    },
  };
}

export async function processMissionDelivery(
  message: ConsumeMessage,
  ingressKey: string,
  ingestion: MissionIngestion,
  wait: (ms: number) => Promise<unknown>,
): Promise<string | undefined> {
  const { exchange, routingKey } = message.fields;
  if (exchange !== ICSCORE_EXCHANGE || routingKey !== ICSCORE_ROUTING_KEY)
    return "UNEXPECTED_ROUTE";
  if (message.properties.contentType !== "application/json")
    return "INVALID_CONTENT_TYPE";

  let event;
  try {
    event = parseIcscoreMission(message.content, message.properties.messageId);
  } catch (error) {
    if (error instanceof InvalidMissionMessage) return "INVALID_MESSAGE";
    throw error;
  }

  for (let attempt = 1; ; attempt++) {
    try {
      const outcome = await ingestion.ingest(ingressKey, event);
      switch (outcome) {
        case "EVENT_CONFLICT":
        case "REVISION_CONFLICT":
          return outcome;
        case "INTEGRATION_DISABLED":
          break;
        default:
          return;
      }
    } catch {
      if (attempt === 3) return "DATABASE_RETRY_EXHAUSTED";
      await wait(1000 * attempt);
      continue;
    }
    // A withdrawn integration must stop consuming rather than drain its queue.
    throw new Error("Mission integration disabled.");
  }
}

export function publishMissionDeadLetter(
  channel: ConfirmChannel,
  queue: string,
  message: ConsumeMessage,
  reason: string,
): Promise<void> {
  return new Promise((resolve, reject) => {
    let returned = false;
    const onReturn = () => {
      returned = true;
    };
    const cleanup = () => {
      clearTimeout(timer);
      channel.off("return", onReturn);
    };
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error("Mission DLQ confirmation timeout."));
    }, 10000);
    channel.on("return", onReturn);
    try {
      // Only one delivery is in flight on this channel. basic.return precedes its confirm.
      // Oversized bodies are represented by metadata to avoid unbounded DLQ storage.
      const oversized = message.content.length > MAX_MISSION_BYTES;
      channel.sendToQueue(
        queue,
        oversized ? Buffer.alloc(0) : message.content,
        {
          mandatory: true,
          persistent: true,
          contentType: message.properties.contentType,
          messageId: message.properties.messageId,
          headers: {
            "x-kivo-reason": reason,
            "x-kivo-original-exchange": message.fields.exchange,
            "x-kivo-original-routing-key": message.fields.routingKey,
            "x-kivo-original-size": message.content.length,
          },
        },
        (error) => {
          cleanup();
          if (error || returned)
            reject(new Error("Mission DLQ delivery failed."));
          else resolve();
        },
      );
    } catch (error) {
      cleanup();
      reject(error);
    }
  });
}

export async function settleMissionDelivery(
  channel: ConfirmChannel,
  config: Pick<IngressConfig, "queue" | "deadLetterQueue">,
  message: ConsumeMessage,
  ingestion: MissionIngestion,
  wait: (ms: number) => Promise<unknown>,
) {
  const reason = await processMissionDelivery(
    message,
    config.queue,
    ingestion,
    wait,
  );
  if (reason)
    await publishMissionDeadLetter(
      channel,
      config.deadLetterQueue,
      message,
      reason,
    );
  channel.ack(message);
}

export async function runMissionConsumer(
  config: IngressConfig,
  ingestion: MissionIngestion,
  isEnabled: () => Promise<boolean>,
  signal: AbortSignal,
) {
  let activeDelivery: Promise<void> | undefined;
  let consumerTag: string | undefined;

  while (!signal.aborted) {
    try {
      if (await isEnabled()) {
        const connection = await amqp.connect(config.connection, {
          timeout: 5000,
        });
        const close = () => {
          void connection.close().catch(() => undefined);
        };
        connection.on("error", () => undefined);
        signal.addEventListener("abort", close, { once: true });
        try {
          if (signal.aborted) return;
          const channel = await connection.createConfirmChannel();
          channel.on("error", () => undefined);
          const ended = new Promise<void>((resolve) => {
            connection.once("close", resolve);
            channel.once("close", resolve);
          });
          await channel.checkExchange(ICSCORE_EXCHANGE);
          await channel.checkQueue(config.queue);
          await channel.checkQueue(config.deadLetterQueue);
          await channel.prefetch(1);
          // await channel.consume(
          //   config.queue,
          //   (message) => {
          //     if (!message) return close();
          //     void settleMissionDelivery(
          //       channel,
          //       config,
          //       message,
          //       ingestion,
          //       (ms) => pause(ms, undefined, { signal }),
          //     ).catch(() => {
          //       // Close with the original delivery unacked so the broker can redeliver it.
          //       close();
          //     });
          //   },
          //   { noAck: false },
          // );
          const result = await channel.consume(
            config.queue,
            (message) => {
              if (!message) return close();

              activeDelivery = settleMissionDelivery(
                channel,
                config,
                message,
                ingestion,
                (ms) => pause(ms, undefined, { signal }),
              ).catch(() => {
                close();
              });
            },
            { noAck: false },
          );

          consumerTag = result.consumerTag;
          if (consumerTag) {
            await channel.cancel(consumerTag);
          }

          await activeDelivery;
          // todo:remove this log
          console.info(`Mission consumer started. Queue: ${config.queue}`);
          await ended;
        } finally {
          signal.removeEventListener("abort", close);
          await connection.close().catch(() => undefined);
        }
      }
    } catch {
      if (!signal.aborted)
        console.error(
          "Mission consumer unavailable. Check broker and integration configuration.",
        );
    }
    await pause(5000, undefined, { signal }).catch(() => undefined);
  }
}
