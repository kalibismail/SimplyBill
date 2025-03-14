import { Router } from "express";
import {
  createProducts,
  getProducts,
  editProduct,
} from "../controllers/productsController";

const router = Router();

router.get("/", getProducts);
router.post("/create", createProducts);
router.patch("/edit/:invoice_id/:product_id", editProduct);
export default router;
