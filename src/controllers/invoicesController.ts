import { Request, Response } from "express";
import pool from "../db";
import { customerIsValid, sellerIsValid } from "../helpers";
import { AuthenticatedRequest } from "../middleware/auth";

export const getInvoices = (req: AuthenticatedRequest, res: Response) => {
  res.json({ id: 1, seller_id: 1234567891011, customer_id: 1 });
};

export const createInvoices = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  try {
    const { seller, customer } = req.body;
    const userId = req.user?.userId;
    if (
      !(await sellerIsValid({ ...seller, user_id: userId })) ||
      !(await customerIsValid({ ...customer, user_id: userId }))
    ) {
      res.status(400).json({ error: "Invalid fields" });
      return;
    }
    const invoiceQuery = await pool.query(
      "SELECT * FROM INVOICES WHERE seller_id = $1 AND customer_id = $2",
      [seller.seller_id, customer.costumer_id]
    );
    if (invoiceQuery.rows.length > 0) {
      res
        .status(409)
        .json({ error: "Invoice with those details already exists" });
      return;
    }
    const invoice = await pool.query(
      "INSERT INTO INVOICES (seller_id, customer_id) VALUES ($1, $2) RETURNING id",
      [seller.seller_id, customer.customer_id]
    );
    const { id } = invoice.rows[0];
    res.status(201).json({
      invoice_id: id,
      sellerDetails: {
        seller_id: seller.seller_id,
        name: seller.name,
        abn: seller.abn,
        address: seller.address,
      },
      customerDetails: {
        customer_id: customer.customer_id,
        name: customer.name,
        abn: customer.abn,
        address: customer.address,
      },
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Server error" });
  }
};
export const editInvoice = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { invoice_id } = req.params;
    const { seller, customer } = req.body;
    const userId = req.user?.userId;

    if (!invoice_id) {
      res.status(400).json({ error: "Invoice ID is required" });
      return;
    }

    if (
      !(await sellerIsValid({ ...seller, user_id: userId })) ||
      !(await customerIsValid({ ...customer, user_id: userId }))
    ) {
      res.status(400).json({ error: "Invalid fields" });
      return;
    }

    const invoiceQuery = await pool.query(
      "SELECT * FROM INVOICES WHERE id = $1",
      [invoice_id]
    );

    if (invoiceQuery.rows.length === 0) {
      res.status(404).json({ error: "Invoice not found" });
      return;
    }

    await pool.query(
      "UPDATE INVOICES SET seller_id = $1, customer_id = $2 WHERE id = $3",
      [seller.seller_id, customer.customer_id, invoice_id]
    );

    res.status(200).json({
      invoice_id: invoice_id,
      sellerDetails: {
        seller_id: seller.seller_id,
        name: seller.name,
        abn: seller.abn,
        address: seller.address,
      },
      customerDetails: {
        customer_id: customer.customer_id,
        name: customer.name,
        abn: customer.abn,
        address: customer.address,
      },
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Server error" });
  }
};


export const deleteInvoice = async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { invoice_id } = req.params; // Get invoice_id from route parameters
      const user_id = req.user?.userId;
  
      if (!invoice_id) {
        res.status(400).json({ error: "Invoice ID is required" });
        return;
      }
  
      // Check if the invoice exists
      const invoiceQuery = await pool.query(
        "SELECT * FROM INVOICES WHERE id = $1 AND seller_id = $2",
        [invoice_id, user_id]
      );
  
      if (invoiceQuery.rows.length === 0) {
        res.status(404).json({ error: "Invoice not found" });
        return;
      }
  
      // Delete the invoice
      await pool.query("DELETE FROM INVOICES WHERE id = $1 AND seller_id = $2", [
        invoice_id,
        user_id,
      ]);
  
      res.status(200).json({ message: "Invoice deleted successfully" });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "Server error" });
    }
  };