import { Router } from "express";
import { createProducts, getProducts , editProduct , getProductsByInvoice } from "../controllers/productsController";

const router = Router();

router.get("/", getProducts);
router.post("/create", createProducts);
router.patch("/edit/:invoice_id/:product_id", editProduct);
router.get("/products/:invoice_id", getProductsByInvoice);
export default router;
