import { describe, expect, it } from "vitest";
import {
	AppError,
	NotFoundError,
	UnauthorizedError,
	ValidationError,
} from "../../../src/shared/errors/AppError";

describe("AppError", () => {
	it("should create error with defaults", () => {
		const error = new AppError("Something failed");
		expect(error.statusCode).toBe(500);
		expect(error.code).toBe("INTERNAL_ERROR");
	});

	it("should create ValidationError", () => {
		const error = ValidationError("Email required");
		expect(error.statusCode).toBe(400);
		expect(error.code).toBe("VALIDATION_ERROR");
	});

	it("should create NotFoundError", () => {
		const error = NotFoundError();
		expect(error.statusCode).toBe(404);
	});

	it("should create UnauthorizedError", () => {
		const error = UnauthorizedError();
		expect(error.statusCode).toBe(401);
		expect(error.code).toBe("UNAUTHORIZED");
	});

	it("should convert to JSON", () => {
		const error = new AppError("Test", 400, "TEST_ERROR", { field: "email" });
		const json = error.toJSON();
		expect(json.error.code).toBe("TEST_ERROR");
	});
});
