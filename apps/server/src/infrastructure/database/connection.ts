import oracledb from "oracledb";
import { getLogger } from "../../shared/logger";
import { getPool } from "./pool";

export async function getConnection(): Promise<oracledb.Connection> {
	const logger = getLogger();

	try {
		const pool = getPool();
		const connection = await pool.getConnection();
		logger.debug("Connection acquired from pool");
		return connection;
	} catch (error) {
		logger.error({ error }, "Failed to get connection from pool");
		throw error;
	}
}

export async function releaseConnection(
	connection: oracledb.Connection,
): Promise<void> {
	try {
		await connection.close();
	} catch (error) {
		const logger = getLogger();
		logger.error({ error }, "Error releasing connection");
	}
}
