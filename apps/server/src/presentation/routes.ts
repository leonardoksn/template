import type { FastifyInstance } from "fastify";
import type { HealthStatus } from "../shared/health";
import { getLogger } from "../shared/logger";
import { getPool } from "../infrastructure/database/pool";
import { authMiddleware } from "./middleware/auth";

export async function registerHealthRoutes(fastify: FastifyInstance) {
	const logger = getLogger();

	fastify.get("/health/live", async (_request, reply) => {
		const health: HealthStatus = {
			status: "ok",
			timestamp: new Date().toISOString(),
			checks: {},
		};
		return reply.status(200).send(health);
	});

	fastify.get("/health/ready", async (_request, reply) => {
		const startTime = Date.now();
		const health: HealthStatus = {
			status: "ok",
			timestamp: new Date().toISOString(),
			checks: {},
		};

		try {
			const pool = getPool();
			const connection = await pool.getConnection();
			await connection.execute("SELECT 1 FROM DUAL");
			await connection.close();
			const responseTime = Date.now() - startTime;
			health.checks.database = {
				status: "ok",
				responseTime,
			};
		} catch (error) {
			const responseTime = Date.now() - startTime;
			health.status = "degraded";
			health.checks.database = {
				status: "error",
				responseTime,
				message: error instanceof Error ? error.message : "Unknown error",
			};
			logger.warn({ error }, "Database health check failed");
		}

		const statusCode = health.status === "ok" ? 200 : 503;
		return reply.status(statusCode).send(health);
	});
}

export async function registerExampleRoutes(fastify: FastifyInstance) {
	const logger = getLogger();

	// Public routes (sem autenticação)
	fastify.get("/api/info", async (_request, reply) => {
		return reply.status(200).send({
			message: "Servidor funcionando",
			timestamp: new Date().toISOString(),
			version: "1.0.0",
		});
	});

	fastify.get("/api/users", async (_request, reply) => {
		const users = [
			{ id: 1, name: "Alice", email: "alice@example.com" },
			{ id: 2, name: "Bob", email: "bob@example.com" },
		];
		return reply.status(200).send(users);
	});

	// Protected routes (com autenticação)
	fastify.post<{ Body: { name: string; email: string } }>(
		"/api/protected",
		{ onRequest: [authMiddleware] },
		async (request, reply) => {
			const { name, email } = request.body;
			logger.info(
				{ correlationId: request.id, name, email },
				"Creating protected resource",
			);
			return reply.status(201).send({
				id: Math.random(),
				name,
				email,
				createdAt: new Date().toISOString(),
			});
		},
	);

	fastify.get<{ Params: { id: string } }>(
		"/api/protected/profile/:id",
		{ onRequest: [authMiddleware] },
		async (request, reply) => {
			const { id } = request.params;
			logger.info(
				{ correlationId: request.id, profileId: id },
				"Fetching protected profile",
			);
			return reply.status(200).send({
				id,
				name: "Protected User",
				email: "user@example.com",
				role: "admin",
				createdAt: "2026-01-01T00:00:00Z",
			});
		},
	);

	fastify.delete<{ Params: { id: string } }>(
		"/api/protected/data/:id",
		{ onRequest: [authMiddleware] },
		async (request, reply) => {
			const { id } = request.params;
			logger.info(
				{ correlationId: request.id, dataId: id },
				"Deleting protected data",
			);
			return reply.status(200).send({
				success: true,
				deletedId: id,
				timestamp: new Date().toISOString(),
			});
		},
	);
}
