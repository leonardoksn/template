export interface HealthStatus {
	status: "ok" | "degraded" | "down";
	timestamp: string;
	checks: {
		database?: {
			status: "ok" | "error";
			responseTime: number;
			message?: string;
		};
	};
}
