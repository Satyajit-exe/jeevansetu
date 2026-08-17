import http from "http";
import { createApp } from "@/app";
import { connectDB } from "@/config/db";
import { initSockets } from "@/sockets";
import { env } from "@/config/env";
import { logger } from "@/utils/logger";

async function main() {
  await connectDB();

  const app = createApp();
  const httpServer = http.createServer(app);
  initSockets(httpServer);

  httpServer.listen(env.port, () => {
    logger.info(`JeevanSetu server listening on port ${env.port} [${env.nodeEnv}]`);
  });

  process.on("SIGTERM", () => {
    logger.info("SIGTERM received, shutting down gracefully");
    httpServer.close(() => process.exit(0));
  });
}

main().catch((err) => {
  logger.error("Fatal startup error", { error: (err as Error).message });
  process.exit(1);
});
