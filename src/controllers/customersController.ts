import { Response } from "express";
import pool from "../db";
import { AuthenticatedRequest } from "./usersController";
import { isValidABN } from "../helpers";

export const getCustomer = (req: AuthenticatedRequest, res: Response) => {
  res.json({ id: 1, name: "Kalib", address: "unsw" });
};

export const createCustomer = async (req: AuthenticatedRequest, res: Response) => {
  try {

    const { name, address, abn } = req.body;
    const userId = req.user?.userId
    if (!name || !address) {
      res.status(400).json({ error: "Missing name or address field" })
      return
    } else if (abn && !isValidABN(String(abn))) {
      res.status(400).json({ error: "Invalid ABN" })
      return
    }
    const customerQuery = await pool.query("SELECT * FROM CUSTOMERS WHERE name = $1 AND address = $2 AND user_id = $3 AND (abn = $4 OR ($4 IS NULL AND abn IS NULL))", [name, address, userId, abn])
    if (customerQuery.rows.length > 0) {
      res.status(409).json({ error: "Customer with those credentials already exists" })
      return
    }
    const customer = await pool.query("INSERT INTO CUSTOMERS (user_id, abn, name, address) VALUES ($1, $2, $3, $4) RETURNING id, abn, name, address", [userId, abn, name, address])
    const { id } = customer.rows[0];

    res.status(201).json({ customer_id: id, name, address, abn });
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: "Server error" });
  }
};