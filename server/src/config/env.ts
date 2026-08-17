import dotenv from "dotenv";
import path from "path";
import fs from "fs";

const rootEnvPath = path.resolve(__dirname, "../../../.env");
if (fs.existsSync(rootEnvPath)) {
  dotenv.config({ path: rootEnvPath });
} else {
  dotenv.config();
}

function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (value === undefined) {
    // Fail fast at boot rather than at first use — makes misconfiguration obvious.
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  isProduction: process.env.NODE_ENV === "production",
  port: Number(process.env.PORT ?? 5000),
  mongodbUri: required("MONGODB_URI", "mongodb://localhost:27017/jeevansetu"),
  jwtSecret: required("JWT_SECRET", "dev_jwt_secret_change_me"),
  jwtRefreshSecret: required("JWT_REFRESH_SECRET", "dev_jwt_refresh_secret_change_me"),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "15m",
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? "7d",
  clientUrl: process.env.CLIENT_URL ?? "http://localhost:5173",
  mapApiKey: process.env.MAP_API_KEY ?? "",
  aiApiKey: process.env.AI_API_KEY ?? "",
  smsApiKey: process.env.SMS_API_KEY ?? "",
};
