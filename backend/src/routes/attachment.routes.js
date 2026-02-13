import { Router } from "express";
import * as attachmentController from "../controllers/attachment.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { upload } from "../middlewares/multer.middleware.js";
import { authorize } from "../middlewares/authorize.middleware.js";

const router = Router();

// router.post("/tasks/:taskId/attachments", verifyJWT, upload.single("file"), attachmentController.uploadTaskAttachment);
// Route: POST /api/v1/attachments/:taskId
// 'file' is the key name we will use in Postman
router.route("/task/:taskId").post(
    verifyJWT, 
    upload.single("file"), 
    attachmentController.uploadTaskAttachment
);
router.get("/task/:taskId", verifyJWT, attachmentController.getTaskAttachments);

router.route("/info/:attachmentId")
    .get(verifyJWT, attachmentController.getAttachmentById)
    .delete(verifyJWT, attachmentController.deleteTaskAttachment);

// router.get("/info/:attachmentId", verifyJWT, attachmentController.getAttachmentById);
// router.delete("/tasks/:taskId/attachments/:attachmentId", verifyJWT, attachmentController.deleteTaskAttachment);
// router.patch("/task/:taskId/attachments/:attachmentId", verifyJWT, upload.single("file"), attachmentController.replaceTaskAttachment);
router.route("/info/:attachmentId/replace").patch(
    verifyJWT,
    upload.single("file"), 
    attachmentController.replaceTaskAttachment
);

// router.delete("/tasks/:taskId/attachments", verifyJWT, attachmentController.bulkDeleteTaskAttachments);
// Route: DELETE /api/v1/attachments/task/:taskId/bulk?workspaceId=...
router.route("/task/:taskId/bulk-delete").delete(
    verifyJWT, 
    authorize(["TASK_EDIT", "TASK_EDIT_OWN"]), 
    attachmentController.bulkDeleteTaskAttachments
);


export default router;
