import type { FastifyReply, FastifyRequest } from "fastify";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
	correlationIdMiddleware,
	getLogger,
	initializeLogger,
} from "../../../src/shared/logger";

describe("Logger", () => {
	beforeEach(() => {
		vi.resetModules();
	});

	it("should initialize logger", () => {
		const logger = initializeLogger("info");
		expect(logger).toBeDefined();
	});

	it("should get initialized logger", () => {
		initializeLogger();
		const logger = getLogger();
		expect(logger).toBeDefined();
	});

	it("should throw if logger not initialized", async () => {
		vi.resetModules();
		const { getLogger: getUninitialized } = await import(
			"../../../src/shared/logger"
		);
		expect(() => getUninitialized()).toThrow("Logger not initialized");
	});

	it("should add correlation ID via middleware", async () => {
		const req = { headers: {} } as unknown as FastifyRequest;
		const res = {
			header: vi.fn().mockReturnThis(),
		} as unknown as FastifyReply;

		const middleware = correlationIdMiddleware();
		await middleware(req, res);

		expect(req.id).toBeDefined();
		expect(res.header).toHaveBeenCalledWith(
			"x-correlation-id",
			expect.any(String),
		);
	});
});
