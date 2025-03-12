import { Router } from "express";
import { loginUsers, registerUsers } from "../controllers/usersController";

const router = Router();

router.post("/register", registerUsers);
router.post("/login", loginUsers);

export default router;
