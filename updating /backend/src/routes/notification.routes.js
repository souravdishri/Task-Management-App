import { Router } from "express";
import * as notificationController from "../controllers/notification.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

router.get("/me", verifyJWT, notificationController.getMyNotifications);
router.get("/me/unread-count", verifyJWT, notificationController.getUnreadNotificationCount);
router.patch("/:notificationId/read", verifyJWT, notificationController.markNotificationAsRead);
router.patch("/read-all", verifyJWT, notificationController.markAllNotificationsAsRead);
router.delete("/:notificationId", verifyJWT, notificationController.deleteNotification);
router.get("/workspaces/:workspaceId", verifyJWT, notificationController.getWorkspaceNotifications);

export default router;
