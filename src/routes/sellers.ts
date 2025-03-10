import { Router } from "express";
import { getSeller } from "../controllers/sellersController";

const router = Router();

router.get("/", getSeller);

export default router;
