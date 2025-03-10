import { Router } from "express";
import customerRoutes from "./customers";
import sellersRoutes from "./sellers";
import productsRoutes from "./products";
import invoicesRoutes from "./invoices";

const router = Router();

router.use("/customers", customerRoutes);
router.use("/products", productsRoutes);
router.use("/invoices", invoicesRoutes);
router.use("/customers", sellersRoutes);

export default router;
