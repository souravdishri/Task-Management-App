import { Router } from "express";
import * as labelController from "../controllers/label.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { authorize } from "../middlewares/authorize.middleware.js";

const router = Router();

router.post("/:workspaceId", verifyJWT, labelController.createLabel);
router.get("/", verifyJWT, labelController.getLabels);
router.get("/:labelId", verifyJWT, labelController.getLabelById);
router.patch("/:labelId", verifyJWT, labelController.updateLabel);
router.delete("/:labelId", verifyJWT, labelController.deleteLabel);

// task-label operations
router.post("/tasks/:taskId/labels/:labelId", verifyJWT, labelController.attachLabelToTask);
router.delete("/tasks/:taskId/labels/:labelId", verifyJWT, labelController.removeLabelFromTask);

router.patch("/bulk-attach/:workspaceId", 
    verifyJWT, 
    authorize(["TASK_EDIT", "TASK_EDIT_OWN"]), 
    labelController.bulkAttachLabels
);

// router.patch("/bulk-attach", verifyJWT, labelController.bulkAttachLabels);
router.patch("/bulk-remove/:workspaceId", 
    verifyJWT,
    authorize(["TASK_EDIT", "TASK_EDIT_OWN"]), 
    labelController.bulkRemoveLabels
);

export default router;
