import { Router } from "express";
import { healthcheck } from "../controllers/healthcheck.controller.js";

const router = Router();

// Healthcheck Route
router.route("/").get(healthcheck);

export default router;
