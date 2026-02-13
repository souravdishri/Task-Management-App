import { Router } from "express";
import * as workspaceController from "../controllers/workspace.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

router.post("/", verifyJWT, workspaceController.createWorkspace);
router.get("/", verifyJWT, workspaceController.getMyWorkspaces);
router.get("/:workspaceId", verifyJWT, workspaceController.getWorkspaceById);
router.patch("/:workspaceId", verifyJWT, workspaceController.updateWorkspace);
router.delete("/:workspaceId", verifyJWT, workspaceController.archiveWorkspace);

router.post("/:workspaceId/invite", verifyJWT, workspaceController.inviteMember);
router.delete("/:workspaceId/members/:userId", verifyJWT, workspaceController.removeMember);
router.patch("/:workspaceId/members/:userId", verifyJWT, workspaceController.changeMemberRole);
router.post("/:workspaceId/leave", verifyJWT, workspaceController.leaveWorkspace);
router.patch("/:workspaceId/transfer-ownership", verifyJWT, workspaceController.transferOwnership);

export default router;
