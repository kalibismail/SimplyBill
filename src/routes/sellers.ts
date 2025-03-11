import { Router } from "express";
import { createSeller, getSeller } from "../controllers/sellersController";

const router = Router();

router.get("/", getSeller);
router.post("/create", createSeller)

export default router;
