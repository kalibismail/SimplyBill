import { Router } from "express";
import { createInvoices, getInvoices } from "../controllers/invoicesController";

const router = Router();

router.get("/", getInvoices);
router.post("/create", createInvoices)

export default router;
