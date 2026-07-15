import Fastify from "fastify";
import { beforeAll, describe, expect, it } from "vitest";
import { registerHealthRoutes } from "../../src/presentation/routes";
import { initializeLogger } from "../../src/shared/logger";

describe("Health Routes", () => {
	let fastify: ReturnType<typeof Fastify>;

	beforeAll(async () => {
		initializeLogger("error");
		fastify = Fastify();
		await registerHealthRoutes(fastify);
	});

	it("should return 200 for liveness", async () => {
		const res = await fastify.inject({
			method: "GET",
			url: "/health/live",
		});
		expect(res.statusCode).toBe(200);
		const body = JSON.parse(res.body);
		expect(body.status).toBe("ok");
	});

	it("should return 503 for readiness when pool not initialized", async () => {
		const res = await fastify.inject({
			method: "GET",
			url: "/health/ready",
		});
		// Status is 503 when database check fails (pool not initialized)
		expect(res.statusCode).toBe(503);
		const body = JSON.parse(res.body);
		expect(body.status).toBe("degraded");
		expect(body.checks.database).toBeDefined();
	});
});
