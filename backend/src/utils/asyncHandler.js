//src/utils/asyncHandler.js

/**
 * Higher-Order Function (HOF) wrapper for async route handlers
 * Automatically catches errors from async functions and passes them to error middleware
 * 
 * Prevents uncaught promise rejections and unhandled errors in async routes
 * 
 * @param {Function} requestHandler - Async express route handler (req, res, next)
 * @returns {Function} Express middleware that wraps the requestHandler
 * 
 * @example
 * // Usage in controllers:
 * const getUser = asyncHandler(async (req, res) => {
 *     const user = await User.findById(req.params.id);
 *     if (!user) throw new ApiError(404, "User not found");
 *     res.json(new ApiResponse(200, user));
 * });
 * 
 * // Without asyncHandler: Server crashes on unhandled promise rejections
 * // With asyncHandler: Errors are caught and sent to error middleware
 */
const asyncHandler = (requestHandler) => {
    return (req, res, next) => {
        // Wrap in Promise to catch both sync and async errors
        Promise.resolve(requestHandler(req, res, next))
            .catch((err) => {
                // Pass error to global error handler
                next(err);
            });
    };
};

export { asyncHandler };
