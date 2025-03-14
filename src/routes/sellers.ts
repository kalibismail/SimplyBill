import { Router } from "express";
import {
  createSeller,
  getSeller,
  editSeller,
} from "../controllers/sellersController";

const router = Router();

router.get("/", getSeller);
router.post("/create", createSeller);
router.patch("/edit/:abn", editSeller); // Add this line for editing seller
export default router;
