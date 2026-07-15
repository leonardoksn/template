import fastifyCors from "@fastify/cors";
import { createContext } from "@template/api/context";
import { appRouter, type AppRouter } from "@template/api/routers/index";
import { env } from "@template/env/server";
import {
	fastifyTRPCPlugin,
	type FastifyTRPCPluginOptions,
} from "@trpc/server/adapters/fastify";
import Fastify, { type FastifyInstance } from "fastify";
import { v4 as uuidv4 } from "uuid";
import { errorHandler } from "./presentation/middleware/errorHandler";
import { registerHealthRoutes } from "./presentation/routes";
import { correlationIdMiddleware, getLogger, initializeLogger } from "./shared/logger";

async function start() {
	// Initialize logger
	initializeLogger(process.env.LOG_LEVEL || "info");
	const logger = getLogger();

	logger.info({ env: process.env.NODE_ENV }, "Starting server");

	// Create Fastify instance, wiring the shared pino logger and deriving the
	// request id (used for correlation-id log binding) from the incoming
	// header when present, generating one otherwise.
	// Cast to the base FastifyInstance type: passing our concrete pino
	// `Logger` as `loggerInstance` makes Fastify infer a narrower logger
	// generic than the `FastifyBaseLogger` default used across this file
	// (e.g. in presentation/routes.ts), which are structurally incompatible
	// on `childLoggerFactory`. The underlying runtime object is unaffected.
	const fastify = Fastify({
		loggerInstance: logger,
		genReqId: (req) => {
			const header = req.headers["x-correlation-id"];
			return typeof header === "string" ? header : uuidv4();
		},
	}) as unknown as FastifyInstance;

	// Middleware
	fastify.register(fastifyCors, {
		origin: env.CORS_ORIGIN,
		methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
		allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
		credentials: true,
		maxAge: 86400,
	});

	fastify.addHook("onRequest", correlationIdMiddleware());

	// Health routes
	await registerHealthRoutes(fastify);

	// tRPC routes
	fastify.register(fastifyTRPCPlugin, {
		prefix: "/trpc",
		trpcOptions: {
			router: appRouter,
			createContext,
			onError({ path, error }) {
				logger.error({ path }, error.message);
			},
		} satisfies FastifyTRPCPluginOptions<AppRouter>["trpcOptions"],
	});

	// Legacy root route
	fastify.get("/", async () => {
		return "OK";
	});

	// Error handler
	fastify.setErrorHandler(errorHandler);

	// Graceful shutdown
	let isShuttingDown = false;

	async function gracefulShutdown(signal: string) {
		if (isShuttingDown) return;
		isShuttingDown = true;

		logger.info({ signal }, "Graceful shutdown initiated");

		const shutdownTimeout = setTimeout(() => {
			logger.warn("Shutdown timeout exceeded, force closing");
			process.exit(1);
		}, 10000);

		try {
			await fastify.close();
			logger.info("Fastify closed");
			clearTimeout(shutdownTimeout);
			process.exit(0);
		} catch (error) {
			logger.error({ error }, "Error during graceful shutdown");
			process.exit(1);
		}
	}

	process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
	process.on("SIGINT", () => gracefulShutdown("SIGINT"));

	// Start server
	await fastify.listen({ port: 3000, host: "0.0.0.0" });
	logger.info("Server listening on port 3000");
}

start().catch((error) => {
	const logger = getLogger();
	logger.error({ error }, "Failed to start server");
	process.exit(1);
});
