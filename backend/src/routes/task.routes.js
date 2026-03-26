import { Router } from "express";
import * as taskController from "../controllers/task.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import labelRouter from "./label.routes.js";
import attachmentRouter from "./attachment.routes.js";
import commentRouter from "./comment.routes.js";

import { authorize } from "../middlewares/authorize.middleware.js";

const router = Router();

// Task core routes
router.post("/", verifyJWT, taskController.createTask);
router.get("/", verifyJWT, taskController.getTasks);
router.get("/:taskId", verifyJWT, taskController.getTaskById);
router.patch("/:taskId", verifyJWT, taskController.updateTask);
router.delete("/:taskId", verifyJWT, taskController.archiveTask);
router.patch("/:taskId/unarchive", verifyJWT, taskController.unarchiveTask);
router.delete("/:taskId/permanent", verifyJWT, taskController.deleteTaskPermanently);

router.post("/:taskId/assignees", verifyJWT, taskController.assignUsersToTask);
router.delete("/:taskId/assignees/:userId", verifyJWT, taskController.unassignUserFromTask);
router.post("/:taskId/assign-self", verifyJWT, taskController.assignTaskToSelf);

router.patch("/:taskId/status", verifyJWT, taskController.updateTaskStatus);


// router.post("/test-body", verifyJWT, taskController.testBody);
// router.patch("/reorder/:workspaceId", reorderTasks);
router.route("/reorder/:workspaceId").patch(
    verifyJWT,
    taskController.reorderTasks
);

// router.patch("/reorderTasks", verifyJWT, taskController.reorderTasks);
// router.patch("/bulk-update", verifyJWT, taskController.bulkUpdateTasks);

// Only users with one of these permissions can even hit the controller
router.route("/bulk-update/:workspaceId").patch(
    verifyJWT, 
    authorize(["TASK_EDIT", "TASK_EDIT_OWN"]), 
    taskController.bulkUpdateTasks
);


router.post("/:taskId/labels", verifyJWT, taskController.addLabelsToTask);
router.delete("/:taskId/labels/:labelId", verifyJWT, taskController.removeLabelFromTask);

// Mount sub-routers
router.use("/", labelRouter); // label endpoints under /api/v1/tasks/... if used
router.use("/", attachmentRouter);
router.use("/", commentRouter);

export default router;
