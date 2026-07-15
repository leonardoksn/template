import type { FastifyError, FastifyReply, FastifyRequest } from "fastify";
import { AppError } from "../../shared/errors/AppError";
import { getLogger } from "../../shared/logger";

export async function errorHandler(
	error: FastifyError | AppError | Error,
	req: FastifyRequest,
	res: FastifyReply,
) {
	const logger = getLogger();
	const correlationId = req.id;

	if (error instanceof AppError) {
		logger.warn(
			{
				correlationId,
				code: error.code,
				statusCode: error.statusCode,
				context: error.context,
			},
			error.message,
		);

		return res.status(error.statusCode).send(error.toJSON());
	}

	const message = error instanceof Error ? error.message : "Unknown error";
	logger.error(
		{
			correlationId,
			stack: error instanceof Error ? error.stack : undefined,
		},
		message,
	);

	return res.status(500).send({
		error: {
			message: "Internal server error",
			code: "INTERNAL_ERROR",
		},
	});
}
