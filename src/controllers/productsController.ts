import { Request, Response } from "express";
import { AuthenticatedRequest } from "./usersController";
import pool from "../db";

export const getProducts = (req: Request, res: Response) => {
  res.json({
    id: 1,
    invoice_id: 1,
    description: "PVC Pipe",
    rate: 20,
    quantity: 2,
  });
};

export const createProducts = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  try {
    const { invoice_id, description, rate, quantity } = req.body;
    const user_id = req.user?.userId;
    if (!invoice_id || !description || !rate || !quantity) {
      res.status(400).json({ error: "Invalid fields" });
      return;
    }
    const productsQuery = await pool.query(
      "SELECT * FROM PRODUCTS WHERE invoice_id = $1",
      [invoice_id]
    );
    const productId = productsQuery.rows.length + 1;
    const product = await pool.query(
      "INSERT INTO PRODUCTS (id, invoice_id, description, rate, quantity) VALUES ($1, $2, $3, $4, $5)",
      [productId, invoice_id, description, rate, quantity]
    );
    res.status(201).json({
      product_id: productId,
      invoice_id,
      description,
      rate,
      quantity,
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Server error" });
  }
};
