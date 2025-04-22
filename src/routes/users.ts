import { Router } from "express";
import {
  deleteUser,
  forgotPassword,
  loginUsers,
  registerUsers,
  resetPassword,
} from "../controllers/usersController";
import { validateToken } from "../middleware/auth";

const router = Router();

router.post("/register", registerUsers);
router.post("/login", loginUsers);
router.delete("/delete", validateToken, deleteUser);
router.post("/reset-password", resetPassword);
router.post("/forgot-password", forgotPassword);

export default router;
