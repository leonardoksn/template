import type { FastifyReply, FastifyRequest } from "fastify";
import type { Logger } from "pino";
import pino from "pino";
import pinoHttp from "pino-http";
import { v4 as uuidv4 } from "uuid";

let logger: Logger;

export function initializeLogger(level = "info"): Logger {
	logger = pino({
		level,
		timestamp: pino.stdTimeFunctions.isoTime,
		transport:
			process.env.NODE_ENV === "production"
				? undefined
				: {
						target: "pino-pretty",
						options: {
							colorize: true,
							translateTime: "SYS:standard",
							ignore: "pid,hostname",
						},
					},
	});
	return logger;
}

export function getLogger(): Logger {
	if (!logger) {
		throw new Error("Logger not initialized. Call initializeLogger() first.");
	}
	return logger;
}

export function pinoFastifyMiddleware() {
	return pinoHttp({
		logger: getLogger(),
		genReqId: (req) => {
			const correlationId = req.headers["x-correlation-id"] as string;
			return correlationId || uuidv4();
		},
		customSuccessMessage: (req, res) => {
			return `${req.method} ${req.url} ${res.statusCode}`;
		},
		customErrorMessage: (req, res, error) => {
			return `${req.method} ${req.url} ${res.statusCode} - ${error.message}`;
		},
	});
}

export function correlationIdMiddleware() {
	return async (req: FastifyRequest, res: FastifyReply) => {
		const correlationId =
			(req.headers["x-correlation-id"] as string) || uuidv4();
		req.id = correlationId;
		res.header("x-correlation-id", correlationId);
	};
}
