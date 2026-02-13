import { Router } from "express";
import * as activityController from "../controllers/taskActivity.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

// router.get("/tasks/:taskId/activities", verifyJWT, activityController.getTaskActivities);

// router.get("/:activityId", verifyJWT, activityController.getActivityById);
// router.post("/", activityController.createTaskActivity); // internal, may be protected differently
// router.delete("/:activityId", verifyJWT, activityController.deleteActivity);
// router.get("/workspaces/:workspaceId", verifyJWT, activityController.getWorkspaceActivityFeed);

// router.get("/users/:userId", verifyJWT, activityController.getUserActivityFeed);
// router.patch("/:activityId/read", verifyJWT, activityController.markActivityAsRead);

// router.patch("/read", verifyJWT, activityController.markAllActivitiesAsRead);


// All activity routes require a logged-in user
router.use(verifyJWT);

// 1. Feeds (Timeline & Pulse)
router.route("/task/:taskId").get(activityController.getTaskActivities);
router.route("/workspace/:workspaceId").get(activityController.getWorkspaceActivityFeed);
router.route("/user/:userId").get(activityController.getUserActivityFeed);

// 2. Single Activity Management
router.route("/info/:activityId")
    .get(activityController.getActivityById)
    .delete(activityController.deleteActivity);

// 3. Read Tracking (Toggling the "Blue Dot")
router.route("/mark-all-read").patch(activityController.markAllActivitiesAsRead);
router.route("/:activityId/read").patch(activityController.markActivityAsRead);

export default router;

