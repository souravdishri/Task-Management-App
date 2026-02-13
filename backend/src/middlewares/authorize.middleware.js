// src/middlewares/authorize.middleware.js

import { ROLE_PERMISSIONS } from "../constants/permissions.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

/**
 * Authorization Middleware
 * Checks if the authenticated user has the required permission for the workspace role
    * @param {string} requiredPermission - The permission required to access the route
    * @returns {function} Middleware function
*/

// import { ROLE_PERMISSIONS } from "../constants/permission.js";
// import { ApiError } from "../utils/ApiError.js";
// import { asyncHandler } from "../utils/asyncHandler.js";

export const authorize = (requiredPermission) =>
    asyncHandler(async (req, res, next) => {
        const workspaceId = req.params.workspaceId || req.headers["x-workspace-id"] || req.query.workspaceId;
        if (!workspaceId) {
            throw new ApiError(400, "Workspace context is required");
        }

        // Find membership
        const membership = req.user.workspaces.find(
            (ws) => ws.workspace.toString() === workspaceId
        );
        const workspaceRole = membership?.role;

        if (!workspaceRole) {
            throw new ApiError(403, "Access denied: No role assigned in this workspace");
        }

        // Look up permissions
        const userPermissions = ROLE_PERMISSIONS[workspaceRole] || [];

        // 1. Convert single string to array if necessary so we can use .some()
        const requiredArray = Array.isArray(requiredPermission)
            ? requiredPermission
            : [requiredPermission];

        // 2. Check if user has AT LEAST ONE of the required permissions
        const hasAccess = requiredArray.some(p => userPermissions.includes(p));

        if (!hasAccess) {
            throw new ApiError(403, "Permission denied", [
                { field: "permission", message: `Required: ${requiredArray.join(" or ")}` },
            ]);
        }

        // 3. Attach permissions to req so the controller can use them for ownership checks
        req.userWorkspacePermissions = userPermissions;

        next();
    });


// Notes:
// In simple terms, a Higher-Order Function (HOF) is a function that treats other functions like "data." 
// Normally, functions take strings or numbers as inputs. 
// A Higher-Order Function is special because it can do one of two things: 
// Take a function as an input (like a callback).
// Return a new function as its output (like a factory). 
