// src/controllers/auth.controller.js

import jwt from "jsonwebtoken";
import { User } from "../models/user.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { validateObjectId, validateRequired, validateEmail } from "../utils/validators.js";

// HELPERS
// This function is used to generate access and refresh tokens for the user
const generateTokens = async (userId) => {
    try {
        // Find the user by ID and generate access and refresh tokens
        const user = await User.findById(userId)
        // here `user` means the user object that we found by ID
        const accessToken = user.generateAccessToken()
        const refreshToken = user.generateRefreshToken()

        // Update the user's refresh token in the database
        user.refreshToken = refreshToken    // adding values to the user object
        await user.save({ validateBeforeSave: false })              // used to skip validation for the `refreshToken` field

        return { accessToken, refreshToken }

    } catch (error) {
        throw new ApiError(500, "Something went wrong while generating access and refresh tokens")
    }
};

/**
 * Register a new user
 * @route POST /api/v1/auth/register
 * @param {string} req.body.fullName - User's full name
 * @param {string} req.body.email - User's email
 * @param {string} req.body.username - User's username
 * @param {string} req.body.password - User's password
 * @returns {Object} User object and tokens
 * @throws {ApiError} If validation fails or user already exists
 */
const register = asyncHandler(async (req, res) => {
    const { fullName, email, username, password } = req.body;

    // Validate required fields
    validateRequired(fullName, "Full Name");
    validateRequired(email, "Email");
    validateRequired(username, "Username");
    validateRequired(password, "Password");
    validateEmail(email);

    console.log("Validation passed for registration input");

    // Check if user already exists (by email or username)
    const existingUser = await User.findOne({
        $or: [{ email: email.toLowerCase() }, { username: username.toLowerCase() }]
    });
    console.log("Existing user check completed:", existingUser ? "User found" : "No user found");

    if (existingUser) {
        throw new ApiError(409, "User with this email or username already exists", [
            { field: "email", message: existingUser.email === email ? "Email already registered" : "" },
            { field: "username", message: existingUser.username === username ? "Username already taken" : "" }
        ]);
    }

    // Create new user
    /*
    // User.create() saves directly to the DB.
    // new User({ ...}) just creates a document in memory — you need await user.save() to persist it.
    // create() is basically a shortcut for new + save.
    // */
    const user = await User.create({
        fullName,
        email: email.toLowerCase(),
        username: username.toLowerCase(),
        password
    });
    console.log("User creation attempted:", user ? "User created" : "User creation failed");

    if (!user) {
        throw new ApiError(500, "Failed to register user");
    }
    console.log("User registered successfully:", user._id);
    // Generate tokens (accessToken & refreshToken)
    const { accessToken, refreshToken } = await generateTokens(user._id)

    // Fetch user without sensitive fields
    const registeredUser = await User.findById(user._id).select("-password -refreshToken");

    if (!registeredUser) {
        throw new ApiError(500, "Failed to retrieve registered user");
    }

    const cookieOptions = {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "None" : "Lax",
    }


    return res.status(201)
        .cookie("accessToken", accessToken, cookieOptions)
        .cookie("refreshToken", refreshToken, cookieOptions)
        .json(
            new ApiResponse(201, {
                user: registeredUser,
                accessToken,
            },
                "User registered successfully"
            )
        );
});

/**
 * Login (email or username)
 * @route POST /api/v1/auth/login
 * @param {string} req.body.identifier - User's email or username
 * @param {string} req.body.password - User's password
 * @returns {Object} User object and tokens
 * @throws {ApiError} If credentials are invalid
 */
const login = asyncHandler(async (req, res) => {
    const { identifier, password } = req.body;

    // Validate required fields
    validateRequired(identifier, "Email or Username");
    validateRequired(password, "Password");

    // Find user by email or username
    const user = await User.findOne({
        $or: [
            { email: identifier.toLowerCase() },
            { username: identifier.toLowerCase() }
        ]
    }).select("+password +refreshToken");
    console.log("User lookup for login completed:", user ? "User found" : "No user found");

    if (!user) {
        throw new ApiError(401, "Invalid credentials");
    }

    if (!user.isActive || user.isDeleted) {
        throw new ApiError(401, "Account is disabled");
    }

    if (user.isLocked()) {
        throw new ApiError(401, "Account is locked. Please try again later.");
    }

    // Check password
    const isPasswordValid = await user.isPasswordCorrect(password);

    if (!isPasswordValid) {
        user.failedLoginAttempts += 1;

        // If threshold reached, lock account and return locked status
        if (user.failedLoginAttempts >= 5) {
            user.lockUntil = Date.now() + 15 * 60 * 1000; // 15 mins
            await user.save({ validateBeforeSave: false });
            throw new ApiError(423, "Account is locked due to multiple failed login attempts. Please try again later.");
        }

        // Otherwise persist failed attempt and return invalid credentials
        await user.save({ validateBeforeSave: false });
        throw new ApiError(401, "Invalid credentials");
    }

    // Reset security counters
    user.failedLoginAttempts = 0;
    user.lockUntil = undefined;
    user.lastLoginAt = new Date();

    // Generate tokens
    const { accessToken, refreshToken } = await generateTokens(user._id)

    // Fetch user without sensitive fields
    const loggedInUser = await User.findById(user._id).select("-password -refreshToken");
    console.log("User retrieval after successful login:", loggedInUser ? "User found" : "No user found");

    if (!loggedInUser) {
        throw new ApiError(500, "Failed to retrieve logged in user");
    }

    // Set cookies options 
    const cookieOptions = {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "None" : "Lax",
    }

    // Send response with cookies
    return res.status(200)
        .cookie("accessToken", accessToken, cookieOptions)
        .cookie("refreshToken", refreshToken, cookieOptions)
        .json(
            new ApiResponse(200, {
                user: loggedInUser,
                accessToken,
            },
                "User logged in successfully")
        );
});

/**
 * Logout user
 * @route POST /api/v1/auth/logout
 * @param {Object} req.user - Authenticated user from middleware
 * @returns {Object} Success message
 * @throws {ApiError} If user not authenticated
 */
const logout = asyncHandler(async (req, res) => {
    // Clear refresh token from database
    await User.findByIdAndUpdate(
        req.user._id,
        {
            $unset: { refreshToken: 1 }
        },
        { new: true }       // return the updated document
    );

    const cookieOptions = {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "None" : "Lax",
    }

    // Clear cookies and send response
    return res.status(200)
        .clearCookie("accessToken", cookieOptions)
        .clearCookie("refreshToken", cookieOptions)
        .json(
            new ApiResponse(200, {}, "User logged out successfully")
        );
});

/**
 * Refresh access token
 * @route POST /api/v1/auth/refresh-token
 * @param {string} req.cookies.refreshToken - Refresh token from cookies
 * @param {string} req.body.refreshToken - Refresh token from body (fallback)
 * @returns {Object} New access token
 * @throws {ApiError} If refresh token is invalid
 */
const refreshAccessToken = asyncHandler(async (req, res) => {
    const incomingRefreshToken = req.cookies.refreshToken || req.body.refreshToken

    if (!incomingRefreshToken) {
        throw new ApiError(401, "Unauthorized request - no refresh token provided");
    }

    try {
        const decodedToken = jwt.verify(
            incomingRefreshToken,
            process.env.REFRESH_TOKEN_SECRET
        );

        const user = await User.findById(decodedToken?._id).select("+refreshToken");

        if (!user) {
            throw new ApiError(401, "Unauthorized request - user not found");

        }

        if (user?.refreshToken !== incomingRefreshToken) {
            throw new ApiError(401, "Refresh token is invalid or revoked or expired");
        }

        const { accessToken, refreshToken } = await generateTokens(user._id)

        const cookieOptions = {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: process.env.NODE_ENV === "production" ? "None" : "Lax",
        }

        // Send new tokens in cookies and response
        return res.status(200)
            .cookie("accessToken", accessToken, cookieOptions)
            .cookie("refreshToken", refreshToken, cookieOptions)
            .json(
                new ApiResponse(200, {
                    accessToken,
                },
                    "Access token refreshed successfully")
            )

    } catch (error) {
        throw new ApiError(401,
            process.env.NODE_ENV === "development"
                ? error.message
                : "Invalid refresh token"
        );
    }

});

/**
 * Get current user
 * @route GET
 * @param {Object} req.user - Authenticated user from middleware
 * @returns {Object} User profile
 * @throws {ApiError} If user not authenticated
 */
const getMe = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user?._id)
        .select("-password -refreshToken");

    if (!user) {
        throw new ApiError(404, "User not found");
    }

    return res.status(200)
        .json(
            new ApiResponse(200, { user }, "User profile retrieved successfully")
        );
});

export {
    register,
    login,
    logout,
    refreshAccessToken,
    getMe
};

