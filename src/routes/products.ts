import { Router } from "express";
import { createProducts, getProducts } from "../controllers/productsController";

const router = Router();

router.get("/", getProducts);
router.post("/create", createProducts);

export default router;
