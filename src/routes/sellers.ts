import { Router } from "express";
import {
  createSeller,
  getSeller,
  editSeller,
  deleteSeller,
  getSellerLogo,
  uploadSellerLogo,
  getAllSellers,
} from "../controllers/sellersController";
import multer from "multer";

const upload = multer();

const router = Router();

router.get("/", getSeller);
router.get("/all", getAllSellers);
router.post("/create", createSeller);
router.patch("/edit/:id", editSeller);
router.delete("/delete/:abn", deleteSeller);
router.post("/logo", upload.single("logo"), uploadSellerLogo);
router.get("/logo", getSellerLogo);

export default router;
