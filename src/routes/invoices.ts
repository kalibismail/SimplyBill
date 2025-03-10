import { Router } from "express";
import { getInvoices } from "../controllers/invoicesController";

const router = Router();

router.get("/", getInvoices);

export default router;
