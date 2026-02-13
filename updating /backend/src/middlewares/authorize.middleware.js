// src/middlewares/authorize.middleware.js

import { ROLE_PERMISSIONS } from "../constants/permissions.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

/**
 * Authorization Middleware
 * Checks if the authenticated user has the required permission for the workspace role
 */
export const authorize = (requiredPermission) =>
    asyncHandler(async (req, res, next) => {
        // TODO: 
        // a user can belong to multiple workspaces with different roles per workspace
        // {workspaceRole} should be resolved per request, usually via: req.params.workspaceId or req.task.workspace or req.headers['x-workspace-id']

        // 1. Get the role from the user object (attached by verifyJWT)
        // const { workspaceRole } = req.user;

        // 1.
        const { workspaceRole } = req.user.workspaces.find(ws =>
            ws.workspace.toString() === req.workspaceId
        )?.role

        // 2. Check if role exists
        if (!workspaceRole) {
            throw new ApiError(403, "Access denied: No role assigned to this user");
        }

        // 3. Look up permissions for that role
        const permissions = ROLE_PERMISSIONS[workspaceRole];

        // 4. Validate permission
        if (!permissions || !permissions.includes(requiredPermission)) {
            throw new ApiError(
                403,
                "Permission denied: You do not have the required clearance",
                [{ field: "permission", message: `Missing: ${requiredPermission}` }]
            );
        }

        next(); // Success! Move to the controller
    });




// Notes:
// In simple terms, a Higher-Order Function (HOF) is a function that treats other functions like "data." 
// Normally, functions take strings or numbers as inputs. 
// A Higher-Order Function is special because it can do one of two things: 
// Take a function as an input (like a callback).
// Return a new function as its output (like a factory). 
