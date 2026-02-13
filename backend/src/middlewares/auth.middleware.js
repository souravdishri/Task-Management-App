import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import jwt from "jsonwebtoken";
import { User } from "../models/user.model.js";

/**
 * Authentication Middleware
 * Verifies JWT token from cookies and Authentication header and attaches user to request Object
 * If no valid token is found, responds with 401 Unauthorized
 * 
 * Usage:
 * app.use(verifyJWT); or
 * in route definitions:
 */
const verifyJWT = asyncHandler(async (req, res, next) => {

    try {
        let token;

        // 1. Check for token in cookies (support both `accessToken` and legacy `token`)
        if (req.cookies) {
            if (req.cookies.accessToken) token = req.cookies.accessToken;
            else if (req.cookies.token) token = req.cookies.token;
        }
        // 2. Check for token in Authorization header (Bearer token)
        else if (req.headers.authorization && req.headers.authorization.startsWith("Bearer ")) {
            token = req.headers.authorization.split(" ")[1];

            // req.headers.authorization.startsWith("Bearer ")
            // Checks if the header begins with the word "Bearer " (with a space).
            // req.headers.authorization.split(" ")[1]
            // Splits the string by spaces.
            // Example: "Bearer eyJhbGci..." → ["Bearer", "eyJhbGci..."].
            // [1] picks the second element, which is the actual token string.

            // alternative approach :
            // else if (req.headers.authorization && req.headers.authorization.includes("Bearer")) {
            //     token = req.headers.authorization.split(" ")[1]; or token = req.headers.authorization.replace("Bearer ", "");
            // }
        }

        // If no token found, throw Unauthorized error
        if (!token) {
            throw new ApiError(
                401,
                "You are not logged in! Please log in to access this resource.",
                [{ field: "token", message: "No token provided" }]
            );
        }

        // Verify token
        const decodedToken = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);

        // Find user by ID from token payload
        const user = await User.findById(decodedToken?._id).select("-password -refreshToken");

        if (!user) {
            throw new ApiError(401, "Invalid access token - user not found");

        }

        req.user = user;
        // console.log("Authenticated user:", req.user);
        next();     // Proceed to next middleware/route handler

    } catch (error) {
        if (error instanceof ApiError) throw error;
        // throw new ApiError(401, "Invalid or expired access token");
        if (error.name === "TokenExpiredError") {
            throw new ApiError(401, "Access token expired", [{ message: error.message }]);
        }

        if (error.name === "JsonWebTokenError") {
            throw new ApiError(401, "Invalid access token", [{ message: error.message }]);
        }

        throw new ApiError(401, "Invalid or expired access token");
    }

});

export {
    verifyJWT
}



// This is useful in middleware to ensure only authenticated users can access certain routes.


//   if (error instanceof ApiError) throw error;
// If the condition is true, the code re‑throws the error.
// This ensures that the error bubbles up to your global error handler (like Express’s error middleware).
// It prevents swallowing important errors silently. 

// Error handling: Often used to distinguish between custom errors (ApiError) and generic ones.

// instanceof checks whether an object belongs to a particular class or constructor by walking up its prototype chain. 
// That’s why in your earlier example, 
// if (error instanceof ApiError) throw error; 
// ensures only your custom ApiError objects are re‑thrown, while other errors can be handled differently.
