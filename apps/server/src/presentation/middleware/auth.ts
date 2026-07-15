import type { FastifyRequest, FastifyReply } from "fastify";
import { UnauthorizedError } from "../../shared/errors/AppError";

const VALID_TOKENS = ["bearer-example-token-123"];

export async function authMiddleware(
	request: FastifyRequest,
	_reply: FastifyReply,
) {
	const authHeader = request.headers.authorization;

	if (!authHeader) {
		throw UnauthorizedError("Missing authorization header");
	}

	const token = authHeader.replace("Bearer ", "");

	if (!VALID_TOKENS.includes(token)) {
		throw UnauthorizedError("Invalid or expired token");
	}
}
