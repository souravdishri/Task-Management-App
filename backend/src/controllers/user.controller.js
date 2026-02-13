// src/controllers/user.controller.js

import { User } from "../models/user.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
    validateObjectId,
    validateRequired,
    validateEmail
} from "../utils/validators.js";
import { uploadOnCloudinary, deleteFromCloudinary } from "../utils/cloudinary.js";

/**
 * Get current user's profile
 * @route GET /api/v1/users/me
 * @access Private
 */
const getMyProfile = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id).select("-password -refreshToken");
    if (!user) throw new ApiError(404, "User not found");
    return res.status(200).json(new ApiResponse(200, { user }, "Profile fetched"));

});

/**
 * Update current user's profile
 * @route PATCH /api/v1/users/me
 * @access Private
 * @fields fullName, bio, avatar, preferences
 */
const updateMyProfile = asyncHandler(async (req, res) => {
    const { fullName, bio, email, username, preferences } = req.body;

    if (!fullName && !bio && !email && !username && !preferences) {
        throw new ApiError(400, "At least one field is required to update");
    }

    // Validate email if provided
    if (email) validateEmail(email);

    // Check uniqueness for email / username
    if (email || username) {
        const existing = await User.findOne({
            $or: [email && { email: email.toLowerCase() }, username && { username: username.toLowerCase() }].filter(Boolean),
            _id: { $ne: req.user._id }
        });

        if (existing) {
            throw new ApiError(409, "Email or username already in use");
        }
    }

    const updateData = {};
    if (fullName) updateData.fullName = fullName;
    if (bio) updateData.bio = bio;
    if (email) updateData.email = email.toLowerCase();
    if (username) updateData.username = username.toLowerCase();
    if (preferences) updateData.preferences = { ...preferences };

    const updated = await User.findByIdAndUpdate(req.user._id, { $set: updateData }, { new: true }).select("-password -refreshToken");
    if (!updated) throw new ApiError(404, "Failed to update profile");

    return res.status(200).json(new ApiResponse(200, { user: updated }, "Profile updated"));

});

/**
 * Change current user's password
 * @route PATCH /api/v1/users/change-password
 * @access Private
 * @fields currentPassword, newPassword
 */
const changePassword = asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;

    validateRequired(currentPassword, "Current Password");
    validateRequired(newPassword, "New Password");

    const user = await User.findById(req.user._id).select("+password");
    if (!user) throw new ApiError(404, "User not found");

    const ok = await user.isPasswordCorrect(currentPassword);
    if (!ok) throw new ApiError(401, "Current password is incorrect");

    user.password = newPassword;
    await user.save();

    return res.status(200).json(new ApiResponse(200, {}, "Password changed successfully"));

});

/**
 * Update user preferences (theme, language, etc.)
 * @route PATCH /api/v1/users/preferences
 * @access Private
 */
const updatePreferences = asyncHandler(async (req, res) => {
    const { preferences } = req.body;
    if (!preferences) throw new ApiError(400, "Preferences are required");

    const user = await User.findById(req.user._id);
    if (!user) throw new ApiError(404, "User not found");

    user.preferences = { ...user.preferences, ...preferences };
    await user.save();

    return res.status(200).json(new ApiResponse(200, { preferences: user.preferences }, "Preferences updated"));

});

/**
 * Upload / update user avatar
 * @route PATCH /api/v1/users/avatar
 * @access Private
 */
const uploadAvatar = asyncHandler(async (req, res) => {
    const avatarLocalPath = req.file?.path;
    if (!avatarLocalPath) throw new ApiError(400, "No file uploaded");

    const uploadRes = await uploadOnCloudinary(req.file.path, "image");
    if (!uploadRes) throw new ApiError(500, "Failed to upload avatar to cloudinary");

    const user = await User.findById(req.user._id).select("-password -refreshToken");
    if (!user) throw new ApiError(404, "User not found");

    // delete old avatar
    if (user.avatar && user.avatar.public_id) {
        await deleteFromCloudinary(user.avatar.public_id, "image");
    }

    user.avatar = {
        url: uploadRes.secure_url || uploadRes.url,
        public_id: uploadRes.public_id
    };

    await user.save();

    return res.status(200).json(new ApiResponse(200, { avatar: user.avatar }, "Avatar uploaded"));

});

/**
 * Soft delete user account
 * @route DELETE /api/v1/users/me
 * @access Private
 */
const deleteMyAccount = asyncHandler(async (req, res) => {
    const { password } = req.body;
    validateRequired(password, "Password");

    const user = await User.findById(req.user._id).select("+password +refreshToken");
    if (!user) throw new ApiError(404, "User not found");

    const ok = await user.isPasswordCorrect(password);
    if (!ok) throw new ApiError(401, "Invalid password");

    user.isDeleted = true;
    user.isActive = false;
    user.refreshToken = undefined;
    await user.save({ validateBeforeSave: false });

    const cookieOptions = {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "None" : "Lax",
    }

    return res.status(200)
        .clearCookie("accessToken", cookieOptions)
        .clearCookie("refreshToken", cookieOptions)
        .json(new ApiResponse(200, {}, "Account deleted"));

});

/**
 * Get user by ID (admin / internal use)
 * @route GET /api/v1/users/:userId
 * @access Protected (ADMIN / OWNER)
 */
const getUserById = asyncHandler(async (req, res) => {
    const { userId } = req.params;
    validateObjectId(userId, "User ID");

    const user = await User.findById(userId).select("-password -refreshToken");
    if (!user) throw new ApiError(404, "User not found");

    return res.status(200).json(new ApiResponse(200, { user }, "User fetched"));

});

/**
 * Get users by workspace
 * @route GET /api/v1/users/workspace/:workspaceId
 * @access Protected
 */
const getUsersByWorkspace = asyncHandler(async (req, res) => {
    const { workspaceId } = req.params;
    validateObjectId(workspaceId, "Workspace ID");

    const users = await User.find({ "workspaces.workspace": workspaceId, isDeleted: false }).select("-password -refreshToken");

    return res.status(200).json(new ApiResponse(200, { users }, "Workspace users fetched"));

});

export {
    getMyProfile,
    updateMyProfile,
    changePassword,
    updatePreferences,
    uploadAvatar,
    deleteMyAccount,
    getUserById,
    getUsersByWorkspace
};






































// import { User } from "../models/user.model.js";
// import { ApiError } from "../utils/ApiError.js";
// import { ApiResponse } from "../utils/ApiResponse.js";
// import jwt from "jsonwebtoken";
// import { asyncHandler } from "../utils/asyncHandler.js";
// import { validateObjectId, validateRequired, validateEmail } from "../utils/validators.js";





// /**
//  * Update user profile
//  * @route PATCH /api/v1/users/profile
//  * @param {Object} req.user - Authenticated user from middleware
//  * @param {string} req.body.fullName - Updated full name (optional)
//  * @param {string} req.body.email - Updated email (optional)
//  * @param {string} req.body.username - Updated username (optional)
//  * @returns {Object} Updated user profile
//  * @throws {ApiError} If validation fails or email/username already exists
//  */
// const updateUserProfile = asyncHandler(async (req, res) => {
//     const { fullName, email, username } = req.body;

//     // At least one field must be provided
//     if (!fullName && !email && !username) {
//         throw new ApiError(400, "At least one field is required to update");
//     }

//     // Check if email/username already exists (if provided)
//     if (email || username) {
//         const existingUser = await User.findOne({
//             $or: [
//                 email && { email },         // only include if `email` is provided, otherwise ignore/false
//                 username && { username }
//             ].filter(Boolean),              // filter out any `falsey` values (like `undefined`, `false`, etc),(false values will be removed)
//             _id: { $ne: req.user._id }      // (`$ne `= not equal), (`Exclude current logged-in user`)
//         });

//         if (existingUser) {
//             throw new ApiError(409, "Email or username already in use", [
//                 { field: "email", message: existingUser.email === email ? "Email already registered" : "" },
//                 { field: "username", message: existingUser.username === username ? "Username already taken" : "" }
//             ]);
//         }
//     }

//     // Validate email if provided
//     if (email) {
//         validateEmail(email);
//     }

//     // Update user
//     const updateData = {};
//     if (fullName) updateData.fullName = fullName;
//     if (email) updateData.email = email;
//     if (username) updateData.username = username;

//     const updatedUser = await User.findByIdAndUpdate(
//         req.user._id,
//         { $set: updateData },
//         { new: true }
//     ).select("-password -refreshToken");

//     if (!updatedUser) {
//         throw new ApiError(404, "Failed to update user profile");
//     }


//     return res.status(200)
//         .json(
//             new ApiResponse(200, {
//                 user: updatedUser
//             },
//                 "User profile updated successfully"
//             )
//         );
// });

// /**
//  * Change current user password
//  * @route PATCH /api/v1/users/change-password
//  * @param {Object} req.user - Authenticated user from middleware
//  * @param {string} req.body.currentPassword - Current password
//  * @param {string} req.body.newPassword - New password
//  * @returns {Object} Success message
//  * @throws {ApiError} If current password is incorrect
//  */
// const changeUserPassword = asyncHandler(async (req, res) => {
//     const { currentPassword, newPassword } = req.body;

//     validateRequired(currentPassword, "Current Password");
//     validateRequired(newPassword, "New Password");

//     // Verify current password
//     const user = await User.findById(req.user?._id);
//     const isPasswordValid = await user.isPasswordCorrect(currentPassword);

//     if (!isPasswordValid) {
//         throw new ApiError(400, "Current password is incorrect");
//     }

//     // Update password
//     user.password = newPassword;
//     await user.save({ validateBeforeSave: false });

//     return res.status(200)
//         .json(
//             new ApiResponse(200, {}, "Password changed successfully")
//         );
// });

// /**
//  * Delete user account
//  * @route DELETE /api/v1/users/profile
//  * @param {Object} req.user - Authenticated user from middleware
//  * @param {string} req.body.password - User's password for confirmation
//  * @returns {Object} Success message
//  * @throws {ApiError} If password is incorrect
//  */
// const deleteUserAccount = asyncHandler(async (req, res) => {
//     const { password } = req.body;

//     validateRequired(password, "Password");

//     // Verify password
//     const user = await User.findById(req.user?._id);
//     const isPasswordValid = await user.isPasswordCorrect(password);

//     if (!isPasswordValid) {
//         throw new ApiError(401, "Invalid password");
//     }

//     // Delete user
//     await User.findByIdAndDelete(req.user._id);

//     const options = {
//         httpOnly: true,
//         secure: true
//     }

//     // Clear cookies and send response
//     return res.status(200)
//         .clearCookie("accessToken", options)
//         .clearCookie("refreshToken", options)
//         .json(
//             new ApiResponse(200, {}, "User account deleted successfully")
//         );
// });

// export {
//     updateUserProfile,
//     changeUserPassword,
//     deleteUserAccount,
// }