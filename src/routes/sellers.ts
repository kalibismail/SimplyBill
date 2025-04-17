import { Router } from "express";
import {
  createSeller,
  getSeller,
  editSeller,
  getSellerLogo,
  uploadSellerLogo,
  getAllSellers,
  deleteSellerById,
  deleteSellerByAbn,
} from "../controllers/sellersController";
import multer from "multer";

const upload = multer();

const router = Router();

router.get("/", getSeller);
router.get("/all", getAllSellers);
router.post("/create", createSeller);
router.patch("/edit/:id", editSeller);
router.delete("/delete", (req, res) => {
  const { seller_id, abn } = req.query;

  if (seller_id && abn) {
    res.status(400).json({ error: "Provide either id or abn, not both" });
    return;
  }

  if (!seller_id && !abn) {
    res.status(400).json({ error: "Either id or abn is required" });
    return;
  }

  if (seller_id) {
    deleteSellerById(req, res);
    return;
  }

  deleteSellerByAbn(req, res);
});
router.post("/logo", upload.single("logo"), uploadSellerLogo);
router.get("/logo", getSellerLogo);

export default router;
