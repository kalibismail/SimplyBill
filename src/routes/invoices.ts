// src/routes/invoices.ts (assuming this is the file)
import { Router } from "express";
import {
  createInvoices,
  getInvoices,
  editInvoice,
  deleteInvoice,
  getAllInvoices,
} from "../controllers/invoicesController";
import {
  generateInvoiceExcel,
  generateInvoiceUBL,
  validateInvoiceUBL,
} from "../controllers/GenUBLController";

const router = Router();

router.get("/", getInvoices);
router.get("/all", getAllInvoices);
router.post("/create", createInvoices);
router.patch("/edit/:invoice_id", editInvoice);
router.delete("/delete/:invoice_id", deleteInvoice);
router.get("/:invoice_id/generate", generateInvoiceUBL);
router.post("/validate-ubl", validateInvoiceUBL); // Fixed: static path, no colon
router.get("/:id/excel", generateInvoiceExcel);

export default router;
