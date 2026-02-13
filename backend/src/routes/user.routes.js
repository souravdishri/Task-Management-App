import { Router } from "express";
import * as userController from "../controllers/user.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { upload } from "../middlewares/multer.middleware.js";

const router = Router();

router.get("/me", verifyJWT, userController.getMyProfile);
router.patch("/me", verifyJWT, userController.updateMyProfile);
router.patch("/change-password", verifyJWT, userController.changePassword);
router.patch("/preferences", verifyJWT, userController.updatePreferences);
router.route("/avatar").patch(
    verifyJWT,
    upload.single("file"),
    userController.uploadAvatar
);
// router.patch("/avatar", verifyJWT, upload.single("file"), userController.uploadAvatar);
router.delete("/me", verifyJWT, userController.deleteMyAccount);

router.get("/:userId", verifyJWT, userController.getUserById);
router.get("/workspace/:workspaceId", verifyJWT, userController.getUsersByWorkspace);

export default router;
