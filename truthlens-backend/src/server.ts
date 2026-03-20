import { createApp } from "./app";
import { env } from "./config/env";
import { prisma } from "./config/prisma.client";
import { logger } from "./utils/logger";

const app = createApp();

const server = app.listen(env.PORT, () => {
  logger.info(`TruthLens backend listening on port ${env.PORT}`);
});

const shutdown = (signal: string) => {
  logger.info({ signal }, "Graceful shutdown initiated");
  server.close(async () => {
    try {
      await prisma.$disconnect();
    } catch (error) {
      logger.warn({ err: error }, "Error during Prisma disconnect");
    }
    logger.info("HTTP server closed");
    process.exit(0);
  });
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
