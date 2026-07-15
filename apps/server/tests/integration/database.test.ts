import { describe, expect, it } from "vitest";
import { getPool } from "../../src/infrastructure/database/pool";

describe("Database Pool", () => {
	it("should throw if pool not initialized", () => {
		expect(() => getPool()).toThrow("Pool not initialized");
	});
});
