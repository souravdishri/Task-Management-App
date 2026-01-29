// src/middlewares/notFoundHandler.js

import { ApiError } from "../utils/ApiError.js";

/**
 * Middleware to handle 404 - Route Not Found errors
 * Catches all requests to undefined routes
 * 
 * Must be added AFTER all route definitions in app.js:
 * @example
 * app.use("/api/v1/", allRoutes);
 * app.use(notFoundHandler);  // ← Before error handler
 * app.use(errorHandler);     // ← Always last
 */
const notFoundHandler = (req, res, next) => {
    next(
        new ApiError(
            404,                                              // statusCode (1st)
            `Can't find ${req.originalUrl} on this server`,  // message (2nd)
            [{ path: "url", message: "Route not found" }],   // errors (3rd)
            ""                                                // stack (4th)
        )
    );
};

export default notFoundHandler;