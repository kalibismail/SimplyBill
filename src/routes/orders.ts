import { Router } from "express";
import {
  createInvoiceFromOrder,
  fetchOrderDetails,
  loginToOrderAPI,
} from "../controllers/ordersController";

const router = Router();

router.post("/login", loginToOrderAPI);
router.get("/fetch-order/:orderId", fetchOrderDetails);
router.post("/create-invoice", createInvoiceFromOrder);

export default router;
