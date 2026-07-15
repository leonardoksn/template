import { describe, it, expect, beforeAll } from "vitest";
import Fastify from "fastify";
import { initializeLogger } from "../../src/shared/logger";
import { registerHealthRoutes } from "../../src/presentation/routes";

describe("API Routes", () => {
	let fastify: ReturnType<typeof Fastify>;

	beforeAll(async () => {
		initializeLogger("error");
		fastify = Fastify();
		await registerHealthRoutes(fastify);
	});

	describe("Public Routes", () => {
		it("GET /api/info should return server info", async () => {
			const res = await fastify.inject({
				method: "GET",
				url: "/api/info",
			});
			expect(res.statusCode).toBe(200);
			const body = JSON.parse(res.body);
			expect(body.message).toBe("Servidor funcionando");
			expect(body.version).toBe("1.0.0");
			expect(body.timestamp).toBeDefined();
		});

		it("GET /api/users should return users list", async () => {
			const res = await fastify.inject({
				method: "GET",
				url: "/api/users",
			});
			expect(res.statusCode).toBe(200);
			const body = JSON.parse(res.body);
			expect(Array.isArray(body)).toBe(true);
			expect(body.length).toBe(2);
			expect(body[0]).toHaveProperty("id");
			expect(body[0]).toHaveProperty("name");
			expect(body[0]).toHaveProperty("email");
		});
	});

	describe("Protected Routes", () => {
		it("POST /api/protected without auth should return 401", async () => {
			const res = await fastify.inject({
				method: "POST",
				url: "/api/protected",
				payload: { name: "Test", email: "test@example.com" },
			});
			expect(res.statusCode).toBe(401);
		});

		it("POST /api/protected with invalid token should return 401", async () => {
			const res = await fastify.inject({
				method: "POST",
				url: "/api/protected",
				payload: { name: "Test", email: "test@example.com" },
				headers: { authorization: "Bearer invalid-token" },
			});
			expect(res.statusCode).toBe(401);
		});

		it("POST /api/protected with valid token should create resource", async () => {
			const res = await fastify.inject({
				method: "POST",
				url: "/api/protected",
				payload: { name: "Alice", email: "alice@example.com" },
				headers: { authorization: "Bearer bearer-example-token-123" },
			});
			expect(res.statusCode).toBe(201);
			const body = JSON.parse(res.body);
			expect(body.name).toBe("Alice");
			expect(body.email).toBe("alice@example.com");
			expect(body.createdAt).toBeDefined();
		});

		it("GET /api/protected/profile/:id with valid token should return profile", async () => {
			const res = await fastify.inject({
				method: "GET",
				url: "/api/protected/profile/123",
				headers: { authorization: "Bearer bearer-example-token-123" },
			});
			expect(res.statusCode).toBe(200);
			const body = JSON.parse(res.body);
			expect(body.id).toBe("123");
			expect(body.role).toBe("admin");
		});

		it("DELETE /api/protected/data/:id with valid token should delete data", async () => {
			const res = await fastify.inject({
				method: "DELETE",
				url: "/api/protected/data/456",
				headers: { authorization: "Bearer bearer-example-token-123" },
			});
			expect(res.statusCode).toBe(200);
			const body = JSON.parse(res.body);
			expect(body.success).toBe(true);
			expect(body.deletedId).toBe("456");
		});
	});

	describe("Health Routes", () => {
		it("GET /health/live should always return 200", async () => {
			const res = await fastify.inject({
				method: "GET",
				url: "/health/live",
			});
			expect(res.statusCode).toBe(200);
			const body = JSON.parse(res.body);
			expect(body.status).toBe("ok");
		});

		it("GET /health/ready should check database", async () => {
			const res = await fastify.inject({
				method: "GET",
				url: "/health/ready",
			});
			// Returns 503 when pool not initialized
			const body = JSON.parse(res.body);
			expect(body.checks).toHaveProperty("database");
			expect(body.checks.database).toHaveProperty("status");
			expect(["ok", "error"]).toContain(body.checks.database.status);
			expect(typeof body.checks.database.responseTime).toBe("number");
		});
	});
});
