import { Router } from "express";
import * as activityController from "../controllers/taskActivity.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

router.get("/tasks/:taskId/activities", verifyJWT, activityController.getTaskActivities);
router.get("/:activityId", verifyJWT, activityController.getActivityById);
router.post("/", activityController.createTaskActivity); // internal, may be protected differently
router.delete("/:activityId", verifyJWT, activityController.deleteActivity);
router.get("/workspaces/:workspaceId", verifyJWT, activityController.getWorkspaceActivityFeed);
router.get("/users/:userId", verifyJWT, activityController.getUserActivityFeed);
router.patch("/:activityId/read", verifyJWT, activityController.markActivityAsRead);
router.patch("/read", verifyJWT, activityController.markAllActivitiesAsRead);

export default router;
