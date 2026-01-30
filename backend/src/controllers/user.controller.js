import { User } from "../models/user.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { validateObjectId, validateRequired, validateEmail } from "../utils/validators.js";


// This function is used to generate access and refresh tokens for the user
const generateAccessAndRefreshTokens = async (userId) => {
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
}


/**
 * Register a new user
 * @route POST /api/v1/users/register
 * @param {string} req.body.fullName - User's full name
 * @param {string} req.body.email - User's email
 * @param {string} req.body.username - User's username
 * @param {string} req.body.password - User's password
 * @returns {Object} User object and tokens
 * @throws {ApiError} If validation fails or user already exists
 */
const registerUser = asyncHandler(async (req, res) => {
    const { fullName, email, username, password } = req.body;

    // Validate required fields
    validateRequired(fullName, "Full Name");
    validateRequired(email, "Email");
    validateRequired(username, "Username");
    validateRequired(password, "Password");
    validateEmail(email);

    // Check if user already exists (by email or username)
    const existingUser = await User.findOne({
        $or: [{ email }, { username }]
    });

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

    if (!user) {
        throw new ApiError(500, "Failed to register user");
    }

    // Generate tokens (accessToken & refreshToken)
    const { accessToken, refreshToken } = await generateAccessAndRefreshTokens(user._id)

    // Fetch user without sensitive fields
    const registeredUser = await User.findById(user._id).select("-password -refreshToken");

    if (!registeredUser) {
        throw new ApiError(500, "Failed to retrieve registered user");
    }

    const options = {
        httpOnly: true,
        secure: true
    }


    return res.status(201)
        .cookie("accessToken", accessToken, options)
        .cookie("refreshToken", refreshToken, options)
        .json(
            new ApiResponse(201, {
                user: registeredUser,
                accessToken,
                refreshToken
            },
                "User registered successfully"
            )
        );
});

/**
 * Login user
 * @route POST /api/v1/users/login
 * @param {string}
 * @param {string} req.body.password - User's password
 * @returns {Object} User object and tokens
 * @throws {ApiError} If credentials are invalid
 */
const loginUser = asyncHandler(async (req, res) => {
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
    });

    if (!user) {
        throw new ApiError(401, "Invalid email/username or password");
    }

    // Check password
    const isPasswordValid = await user.isPasswordCorrect(password);

    if (!isPasswordValid) {
        throw new ApiError(401, "Invalid email/username or password");
    }

    // Generate tokens
    const { accessToken, refreshToken } = await generateAccessAndRefreshTokens(user._id)

    // Fetch user without sensitive fields
    const loggedInUser = await User.findById(user._id).select("-password -refreshToken");

    if (!loggedInUser) {
        throw new ApiError(500, "Failed to retrieve logged in user");
    }

    // Set cookies options 
    const options = {
        httpOnly: true,
        secure: true
    }

    // Send response with cookies
    return res.status(200)
        .cookie("accessToken", accessToken, options)
        .cookie("refreshToken", refreshToken, options)
        .json(
            new ApiResponse(200, {
                user: loggedInUser,
                accessToken,
                refreshToken
            },
                "User logged in successfully")
        );
});

/**
 * Logout user
 * @route POST /api/v1/users/logout
 * @param {Object} req.user - Authenticated user from middleware
 * @returns {Object} Success message
 * @throws {ApiError} If user not authenticated
 */
const logoutUser = asyncHandler(async (req, res) => {
    // Clear refresh token from database
    await User.findByIdAndUpdate(
        req.user._id,
        {
            $unset: { refreshToken: 1 }
        },
        { new: true }       // return the updated document
    );

    const options = {
        httpOnly: true,
        secure: true
    }

    // Clear cookies and send response
    return res.status(200)
        .clearCookie("accessToken", options)
        .clearCookie("refreshToken", options)
        .json(
            new ApiResponse(200, {}, "User logged out successfully")
        );
});

/**
 * Refresh access token
 * @route POST /api/v1/users/refresh-token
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

        const user = await User.findById(decodedToken?._id);

        if (!user) {
            throw new ApiError(401, "Unauthorized request - user not found");

        }

        if (user?.refreshToken !== incomingRefreshToken) {
            throw new ApiError(401, "Refresh token is invalid or revoked or expired");
        }

        const { accessToken, refreshToken } = await generateAccessAndRefreshTokens(user._id)

        const options = {
            httpOnly: true,
            secure: true
        }

        // Send new tokens in cookies and response
        return res.status(200)
            .cookie("accessToken", accessToken, options)
            .cookie("refreshToken", refreshToken, options)
            .json(
                new ApiResponse(200, {
                    accessToken,
                    refreshToken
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
 * Get current user profile
 * @route GET /api/v1/users/profile
 * @param {Object} req.user - Authenticated user from middleware
 * @returns {Object} User profile
 * @throws {ApiError} If user not authenticated
 */
const getUserProfile = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user?._id)
        .select("-password -refreshToken");

    if (!user) {
        throw new ApiError(404, "User not found");
    }

    return res.status(200)
        .json(
            new ApiResponse(200, user, "User profile retrieved successfully")
        );
});

/**
 * Update user profile
 * @route PATCH /api/v1/users/profile
 * @param {Object} req.user - Authenticated user from middleware
 * @param {string} req.body.fullName - Updated full name (optional)
 * @param {string} req.body.email - Updated email (optional)
 * @param {string} req.body.username - Updated username (optional)
 * @returns {Object} Updated user profile
 * @throws {ApiError} If validation fails or email/username already exists
 */
const updateUserProfile = asyncHandler(async (req, res) => {
    const { fullName, email, username } = req.body;

    // At least one field must be provided
    if (!fullName && !email && !username) {
        throw new ApiError(400, "At least one field is required to update");
    }

    // Check if email/username already exists (if provided)
    if (email || username) {
        const existingUser = await User.findOne({
            $or: [
                email && { email },         // only include if `email` is provided, otherwise ignore/false
                username && { username }
            ].filter(Boolean),              // filter out any `falsey` values (like `undefined`, `false`, etc),(false values will be removed)
            _id: { $ne: req.user._id }      // (`$ne `= not equal), (`Exclude current logged-in user`)
        });

        if (existingUser) {
            throw new ApiError(409, "Email or username already in use", [
                { field: "email", message: existingUser.email === email ? "Email already registered" : "" },
                { field: "username", message: existingUser.username === username ? "Username already taken" : "" }
            ]);
        }
    }

    // Validate email if provided
    if (email) {
        validateEmail(email);
    }

    // Update user
    const updateData = {};
    if (fullName) updateData.fullName = fullName;
    if (email) updateData.email = email;
    if (username) updateData.username = username;

    const updatedUser = await User.findByIdAndUpdate(
        req.user._id,
        { $set: updateData },
        { new: true }
    ).select("-password -refreshToken");

    if (!updatedUser) {
        throw new ApiError(404, "Failed to update user profile");
    }


    return res.status(200)
        .json(
            new ApiResponse(200, {
                user: updatedUser
            },
                "User profile updated successfully"
            )
        );
});

/**
 * Change current user password
 * @route PATCH /api/v1/users/change-password
 * @param {Object} req.user - Authenticated user from middleware
 * @param {string} req.body.currentPassword - Current password
 * @param {string} req.body.newPassword - New password
 * @returns {Object} Success message
 * @throws {ApiError} If current password is incorrect
 */
const changeUserPassword = asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;

    validateRequired(currentPassword, "Current Password");
    validateRequired(newPassword, "New Password");

    // Verify current password
    const user = await User.findById(req.user?._id);
    const isPasswordValid = await user.isPasswordCorrect(currentPassword);

    if (!isPasswordValid) {
        throw new ApiError(400, "Current password is incorrect");
    }

    // Update password
    user.password = newPassword;
    await user.save({ validateBeforeSave: false });

    return res.status(200)
        .json(
            new ApiResponse(200, {}, "Password changed successfully")
        );
});

/**
 * Delete user account
 * @route DELETE /api/v1/users/profile
 * @param {Object} req.user - Authenticated user from middleware
 * @param {string} req.body.password - User's password for confirmation
 * @returns {Object} Success message
 * @throws {ApiError} If password is incorrect
 */
const deleteUserAccount = asyncHandler(async (req, res) => {
    const { password } = req.body;

    validateRequired(password, "Password");

    // Verify password
    const user = await User.findById(req.user?._id);
    const isPasswordValid = await user.isPasswordCorrect(password);

    if (!isPasswordValid) {
        throw new ApiError(401, "Invalid password");
    }

    // Delete user
    await User.findByIdAndDelete(req.user._id);

    const options = {
        httpOnly: true,
        secure: true
    }

    // Clear cookies and send response
    return res.status(200)
        .clearCookie("accessToken", options)
        .clearCookie("refreshToken", options)
        .json(
            new ApiResponse(200, {}, "User account deleted successfully")
        );
});

export {
    registerUser,
    loginUser,
    getUserProfile,
    updateUserProfile,
    changeUserPassword,
    refreshAccessToken,
    logoutUser,
    deleteUserAccount,
}