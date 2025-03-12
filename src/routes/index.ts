import { Router } from "express";
import customerRoutes from "./customers";
import sellersRoutes from "./sellers";
import productsRoutes from "./products";
import invoicesRoutes from "./invoices";
import usersRoutes from "./users";
import { validateToken } from "../controllers/usersController";

const router = Router();

router.use("/customers", validateToken, customerRoutes);
router.use("/products", productsRoutes);
router.use("/invoices", invoicesRoutes);
router.use("/sellers", sellersRoutes);
router.use("/users", usersRoutes);

export default router;
