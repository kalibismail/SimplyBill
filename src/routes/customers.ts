import { Router } from "express";
import {
  createCustomer,
  getCustomer,
} from "../controllers/customersController";

const router = Router();

router.get("/", getCustomer);
router.post("/create", createCustomer);

export default router;
