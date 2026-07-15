import oracledb from "oracledb";
import { env } from "@template/env/server";
import { getLogger } from "../../shared/logger";

let pool: oracledb.Pool | null = null;

export async function initializePool(): Promise<oracledb.Pool> {
	const logger = getLogger();

	if (pool) {
		logger.info("Pool already initialized");
		return pool;
	}

	try {
		pool = await oracledb.createPool({
			user: env.DB_USER,
			password: env.DB_PASSWORD,
			connectString: `${env.DB_HOST}:${env.DB_PORT}/${env.DB_SERVICE_NAME}`,
			poolMin: env.DB_POOL_MIN,
			poolMax: env.DB_POOL_MAX,
			queueTimeout: env.DB_TIMEOUT,
			enableStatistics: process.env.NODE_ENV === "development",
		});

		logger.info(
			{
				min: env.DB_POOL_MIN,
				max: env.DB_POOL_MAX,
				connectString: `${env.DB_HOST}:${env.DB_PORT}/${env.DB_SERVICE_NAME}`,
			},
			"Database pool initialized",
		);

		return pool;
	} catch (error) {
		logger.error({ error }, "Failed to initialize database pool");
		throw error;
	}
}

export function getPool(): oracledb.Pool {
	if (!pool) {
		throw new Error("Pool not initialized. Call initializePool() first.");
	}
	return pool;
}

export async function closePool(): Promise<void> {
	const logger = getLogger();

	if (!pool) {
		return;
	}

	try {
		await pool.close(10);
		logger.info("Database pool closed gracefully");
		pool = null;
	} catch (error) {
		logger.error({ error }, "Error closing database pool");
	}
}
