import { Router } from "express";
import { getCustomer } from "../controllers/customersController";

const router = Router();

router.get("/", getCustomer);

export default router;
