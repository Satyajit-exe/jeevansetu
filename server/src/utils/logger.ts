import winston from "winston";
import { env } from "@/config/env";

// Structured logger. Callers must never pass passwords, JWTs, API keys,
// or medical record content into log metadata — see SKILL notes in README.
export const logger = winston.createLogger({
  level: env.isProduction ? "info" : "debug",
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    env.isProduction ? winston.format.json() : winston.format.combine(winston.format.colorize(), winston.format.simple())
  ),
  transports: [new winston.transports.Console()],
});
