import { Router } from "express";
import * as attachmentController from "../controllers/attachment.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { upload } from "../middlewares/multer.middleware.js";

const router = Router();

router.post("/tasks/:taskId/attachments", verifyJWT, upload.single("file"), attachmentController.uploadTaskAttachment);
router.get("/tasks/:taskId/attachments", verifyJWT, attachmentController.getTaskAttachments);
router.get("/:attachmentId", verifyJWT, attachmentController.getAttachmentById);
router.delete("/:attachmentId", verifyJWT, attachmentController.deleteTaskAttachment);
router.patch("/:attachmentId", verifyJWT, upload.single("file"), attachmentController.replaceTaskAttachment);
router.delete("/tasks/:taskId/attachments", verifyJWT, attachmentController.bulkDeleteTaskAttachments);

export default router;
