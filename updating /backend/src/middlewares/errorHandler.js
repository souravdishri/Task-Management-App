// src/middlewares/errorHandler.js

import { ApiError } from "../utils/ApiError.js";

/**
 * Global Error Handling Middleware
 * Catches all errors from routes and converts them to standardized API errors
 * 
 * MUST BE THE LAST MIDDLEWARE in app.js:
 * app.use(notFoundHandler);
 * app.use(errorHandler);  // ← Always last
 */
const errorHandler = (err, req, res, next) => {
    let error = err;

    // ✅ Convert Mongoose ValidationError
    if (err.name === "ValidationError") {
        const errors = Object.values(err.errors).map(e => ({
            field: e.path,
            message: e.message
        }));
        error = new ApiError(
            400,                        // statusCode (1st)
            "Validation failed",        // message (2nd)
            errors                      // errors (3rd)
        );
    }

    // ✅ Handle Mongoose Duplicate Key Error
    if (err.code === 11000) {
        const field = Object.keys(err.keyValue)[0];
        error = new ApiError(
            409,                                              // statusCode
            `${field} already exists`,                       // message
            [{ field, message: `${field} must be unique` }]  // errors
        );
    }

    // ✅ Handle Mongoose CastError (invalid ID format)
    if (err.name === "CastError") {
        error = new ApiError(
            400,
            `Invalid ${err.path}: ${err.value}`,
            [{ field: err.path, message: "Invalid format" }]
        );
    }

    // ✅ Handle JWT errors
    if (err.name === "JsonWebTokenError") {
        error = new ApiError(
            401,
            "Invalid or malformed token. Please log in again.",
            [{ field: "token", message: "Token validation failed" }]
        );
    }

    // ✅ Handle Token Expiration
    if (err.name === "TokenExpiredError") {
        error = new ApiError(
            401,
            "Token has expired. Please log in again.",
            [{ field: "token", message: "Token expired" }]
        );
    }

    // ✅ Fallback for unknown errors
    if (!(error instanceof ApiError)) {
        error = new ApiError(
            error.statusCode || 500,
            error.message || "Internal Server Error",
            []
        );
    }

    // ✅ Determine final values
    const statusCode = error.statusCode || 500;
    const isDevelopment = process.env.NODE_ENV === "development";

    // ✅ Smart Logging Strategy
    if (isDevelopment) {
        console.error("❌ Error:", {
            message: error.message,
            statusCode,
            errors: error.errors,
            stack: error.stack
        });
    } else {
        // In production, only log operational errors
        if (error.isOperational) {
            console.error("⚠️  Operational Error:", error.message);
        } else {
            console.error("💥 Programming Error:", error);
        }
    }

    // ✅ Send consistent error response
    // res.status(statusCode).json({
    //     success: false,
    //     status: error.status,
    //     statusCode,
    //     message: error.message,
    //     ...(isDevelopment && error.errors && { errors: error.errors }),  // Only in dev
    //     timestamp: error.timestamp
    // });

    const response = error.toJSON();

    // Hide errors in production
    if (!isDevelopment) {
        delete response.errors;
    }

    res.status(statusCode).json(response);
};

export default errorHandler;

