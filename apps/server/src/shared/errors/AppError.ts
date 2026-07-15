export class AppError extends Error {
	readonly statusCode: number;
	readonly code: string;
	readonly context?: Record<string, unknown>;

	constructor(
		message: string,
		statusCode = 500,
		code = "INTERNAL_ERROR",
		context?: Record<string, unknown>,
	) {
		super(message);
		this.name = "AppError";
		this.statusCode = statusCode;
		this.code = code;
		this.context = context;

		Object.setPrototypeOf(this, AppError.prototype);
	}

	toJSON() {
		return {
			error: {
				message: this.message,
				code: this.code,
				...(process.env.NODE_ENV === "development" && {
					context: this.context,
				}),
			},
		};
	}
}

export const ValidationError = (
	message: string,
	context?: Record<string, unknown>,
) => new AppError(message, 400, "VALIDATION_ERROR", context);

export const NotFoundError = (message = "Resource not found") =>
	new AppError(message, 404, "NOT_FOUND");

export const UnauthorizedError = (message = "Unauthorized") =>
	new AppError(message, 401, "UNAUTHORIZED");

export const ConflictError = (
	message: string,
	context?: Record<string, unknown>,
) => new AppError(message, 409, "CONFLICT", context);
