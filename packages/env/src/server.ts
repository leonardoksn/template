import "dotenv/config";
import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

export const env = createEnv({
  server: {
    CORS_ORIGIN: z.url(),
    NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
    // OracleDB (optional, for future use)
    DB_HOST: z.string().default("localhost"),
    DB_PORT: z.coerce.number().default(1521),
    DB_USER: z.string().default("system"),
    DB_PASSWORD: z.string().default("oracle"),
    DB_SERVICE_NAME: z.string().default("XEPDB1"),
    // Connection Pool
    DB_POOL_MIN: z.coerce.number().default(5),
    DB_POOL_MAX: z.coerce.number().default(15),
    DB_TIMEOUT: z.coerce.number().default(10000),
  },
  runtimeEnv: process.env,
  skipValidation: !!process.env.SKIP_ENV_VALIDATION,
  emptyStringAsUndefined: true,
});
