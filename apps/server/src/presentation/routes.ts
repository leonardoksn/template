import type { FastifyInstance } from "fastify";
import type { HealthStatus } from "../shared/health";

export async function registerHealthRoutes(fastify: FastifyInstance) {
	fastify.get("/health/live", async (_request, reply) => {
		const health: HealthStatus = {
			status: "ok",
			timestamp: new Date().toISOString(),
			checks: {},
		};
		return reply.status(200).send(health);
	});

	fastify.get("/health/ready", async (_request, reply) => {
		const health: HealthStatus = {
			status: "ok",
			timestamp: new Date().toISOString(),
			checks: {},
		};
		return reply.status(200).send(health);
	});
}
