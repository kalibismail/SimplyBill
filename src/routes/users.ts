import { Router } from "express";
import { deleteUser, loginUsers, registerUsers } from "../controllers/usersController";

const router = Router();

router.post("/register", registerUsers);
router.post("/login", loginUsers);
router.delete("/delete", deleteUser);

export default router;
