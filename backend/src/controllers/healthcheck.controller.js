import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

/**
 * Healthcheck Controller
 * Simple endpoint to verify that the server is running
 * Responds with a 200 OK and a success message
 * Usage:
 * GET /healthcheck
 */
const healthcheck = asyncHandler(async (req, res) => {
    
    const healthInfo = {
        status: "OK",
        message: "Server is healthy",
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),               // Server uptime in seconds
        environment: process.env.NODE_ENV || "development",
    };

    return res.status(200)
        .json(new ApiResponse(200, healthInfo, "Healthcheck successful"));
});

export { healthcheck };

