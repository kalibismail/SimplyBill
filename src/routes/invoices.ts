import { Router } from "express";
import {
  createInvoices,
  getInvoices,
  editInvoice,
} from "../controllers/invoicesController";

const router = Router();

router.get("/", getInvoices);
router.post("/create", createInvoices);
router.patch("/edit/:invoice_id", editInvoice);
export default router;
