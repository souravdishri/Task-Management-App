// src/utils/ApiError.js

/**
 * Custom Error class for standardized API error responses
 * 
 * Parameter order: statusCode first (matches ApiResponse for consistency)
 * 
 * @example
 * // Usage:
 * throw new ApiError(400, "Validation failed", [{ field: "email" }]);
 * throw new ApiError(404, "User not found");
 * throw new ApiError(500, "Internal server error");
 */
class ApiError extends Error {
    /**
     * @param {number} statusCode - HTTP status code (default: 500)
     * @param {string} message - Error message (default: "Something went wrong")
     * @param {Array} errors - Array of detailed error objects (default: [])
     * @param {string} stack - Custom stack trace (default: auto-captured)
     * @param {*} data - Additional error data (default: null)
     */
    constructor(
        statusCode = 500,
        message = "Something went wrong",
        errors = [],
        stack = "",
        data = null
    ) {
        super(message);

        this.statusCode = statusCode;
        this.message = message;
        this.errors = Array.isArray(errors) ? errors : [];  // Ensure array
        this.data = data;
        this.success = false;

        // Classify error type based on status code
        // 4xx = client error (fail), 5xx = server error (error)
        this.status = statusCode < 400 ? "success" :
            statusCode < 500 ? "fail" :
                "error";

        // Flag to distinguish operational errors (expected) vs programming errors
        this.isOperational = true;
        this.timestamp = new Date().toISOString();

        // Preserve or capture stack trace for debugging
        if (stack) {
            this.stack = stack;
        } else {
            Error.captureStackTrace(this, this.constructor);
        }
    }

    /**
     * Serialize error to JSON for API response
     * Called automatically by JSON.stringify()
     * @returns {Object} Serialized error object
     */
    toJSON() {
        return {
            success: this.success,
            status: this.status,
            statusCode: this.statusCode,
            message: this.message,
            errors: this.errors,
            // data: this.data,
            timestamp: this.timestamp
        };
    }
}

export { ApiError };
