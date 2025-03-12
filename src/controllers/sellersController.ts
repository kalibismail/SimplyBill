import { Response } from "express";
import { AuthenticatedRequest } from "./usersController";
import pool from "../db";
import { isValidABN } from "../helpers";

export const getSeller = (req: AuthenticatedRequest, res: Response) => {
  res.json({ abn: 1234567891011, name: "Kalib", address: "unsw" });
};

export const createSeller = async (req: AuthenticatedRequest, res: Response) => {
  try {

    const { name, address, abn } = req.body;
    const userId = req.user?.userId
    if (!name || !address || !abn) {
      res.status(400).json({ error: "Missing name or address or abn field" })
      return
    } else if (!isValidABN(String(abn))) {
      res.status(400).json({ error: "Invalid ABN" })
      return
    }
    const sellerQuery = await pool.query("SELECT * FROM SELLERS WHERE name = $1 AND address = $2 AND user_id = $3 AND abn = $4", [name, address, userId, abn])
    if (sellerQuery.rows.length > 0) {
      res.status(409).json({ error: "Seller with those credentials already exists" })
      return
    }
    const seller = await pool.query("INSERT INTO SELLERS (user_id, abn, name, address) VALUES ($1, $2, $3, $4) RETURNING id, abn, name, address", [userId, abn, name, address])
    const { id } = seller.rows[0];

    res.status(201).json({ seller_id: id, name, address, abn });
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: "Server error" });
  }
}
