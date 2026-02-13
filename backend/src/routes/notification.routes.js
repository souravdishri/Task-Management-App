import { Router } from "express";
import * as notificationController from "../controllers/notification.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { authorize } from "../middlewares/authorize.middleware.js";

const router = Router();

// User Routes (Personal Inbox)
router.get("/", verifyJWT, notificationController.getMyNotifications);
router.get("/unread-count", verifyJWT, notificationController.getUnreadNotificationCount);
router.patch("/:notificationId/read", verifyJWT, notificationController.markNotificationAsRead);
router.patch("/read-all", verifyJWT, notificationController.markAllNotificationsAsRead);
router.delete("/:notificationId", verifyJWT, notificationController.deleteNotification);

// Admin Routes (Workspace Audit)
router.get(
    "/workspaces/:workspaceId", 
    verifyJWT, 
    authorize(["TASK_EDIT"]),       // only Admins/Owners
    notificationController.getWorkspaceNotifications
);

export default router;
