import { Router } from "express";
import * as commentController from "../controllers/taskComment.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

router.post("/tasks/:taskId/comments", verifyJWT, commentController.addComment);
router.get("/tasks/:taskId/comments", verifyJWT, commentController.getTaskComments);
router.get("/:commentId", verifyJWT, commentController.getCommentById);
router.patch("/:commentId", verifyJWT, commentController.updateComment);
router.delete("/:commentId", verifyJWT, commentController.deleteComment);
router.patch("/:commentId/pin", verifyJWT, commentController.pinComment);
router.patch("/:commentId/unpin", verifyJWT, commentController.unpinComment);
// router.post("/:commentId/reactions", verifyJWT, commentController.addReactionToComment);
// router.delete("/:commentId/reactions", verifyJWT, commentController.removeReactionFromComment);
router.route("/:commentId/toggle-reaction").post(verifyJWT, commentController.toggleCommentReaction);

export default router;
