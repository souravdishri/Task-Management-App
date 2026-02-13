// src/routes/auth.routes.js

import { Router } from "express";
import {
    register,
    login,
    logout,
    refreshAccessToken,
    getMe
} from "../controllers/auth.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

/**
 * AUTH ROUTES (v1)
 * Base: /api/v1/auth
 */

// Public routes
router.post("/register", register);
router.post("/login", login);
router.post("/refresh-token", refreshAccessToken);

// Protected routes
router.post("/logout", verifyJWT, logout);
router.get("/me", verifyJWT, getMe);

export default router;


