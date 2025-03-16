import { Router } from "express";
import {
  createCustomer,
  getCustomer,
  editCustomer,
} from "../controllers/customersController";

const router = Router();

router.get("/", getCustomer);
router.post("/create", createCustomer);
router.patch("/edit/:customer_id", editCustomer);
export default router;
