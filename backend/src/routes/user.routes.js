// src/routes/user.routes.js

import { Router } from "express";
import {
    registerUser,
    loginUser,
    getUserProfile,
    updateUserProfile,
    changeUserPassword,
    refreshAccessToken,
    logoutUser,
    deleteUserAccount
} from "../controllers/user.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

// User Registration
router.route("/register").post(registerUser);

// User Login
router.route("/login").post(loginUser);

// Refresh Access Token
router.route("/refresh-token").post(refreshAccessToken);



// Secured Routes Below
// Get User Profile (Protected)
router.route("/profile").get(verifyJWT, getUserProfile);

// Update User Profile (Protected)
router.route("/profile").patch(verifyJWT, updateUserProfile);

// Change User Password (Protected)
router.route("/change-password").patch(verifyJWT, changeUserPassword);

// Refresh Access Token
// router.route("/refresh-token").post(refreshAccessToken);

// User Logout (Protected)
router.route("/logout").post(verifyJWT, logoutUser);

// Delete User Account (Protected)
router.route("/delete-account").delete(verifyJWT, deleteUserAccount);

export default router;