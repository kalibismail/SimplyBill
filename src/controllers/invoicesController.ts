import { Request, Response } from "express";
import { AuthenticatedRequest } from "./usersController";
import pool from "../db";

export const getInvoices = (req: AuthenticatedRequest, res: Response) => {
  res.json({ id: 1, seller_id: 1234567891011, customer_id: 1 });
};

export const createInvoices = async (req: AuthenticatedRequest, res: Response) => {
  try {

    const { seller, customer } = req.body;
    console.log(`seller:`)
    console.log(seller)
    console.log(`customer:`)
    console.log(customer)
    const userId = req.user?.userId
    if (!sellerIsValid(seller) || !customerIsValid(customer)) {
      res.status(400).json({ error: "invalid fields" });
      return
    }
    // MAYBE DO SOMETHING WITH USERID?
    const invoiceQuery = await pool.query("SELECT * FROM INVOICES WHERE seller_id = $1 AND customer_id = $2", [seller.seller_id, customer.costumer_id])
    console.log(invoiceQuery)
    if (invoiceQuery.rows.length > 0) {
      res.status(409).json({ error: "Invoice with those details already exists" })
      return
    }
    const invoice = await pool.query("INSERT INTO INVOICES (seller_id, customer_id) VALUES ($1, $2) RETURNING id", [seller.seller_id, customer.customer_id])
    const { id } = invoice.rows[0];
    res.status(201).json({
      invoice_id: id,
      sellerDetails: { seller_id: seller.seller_id, name: seller.name, abn: seller.abn, address: seller.address },
      customerDetails: { customer_id: customer.customer_id, name: customer.name, abn: customer.abn, address: customer.address }
    });
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: "Server error" });
  }
}

const sellerIsValid = ({ seller_id, name, abn, address }: { seller_id: number, name: string, abn: number, address: string }): boolean => {
  // TODO can use zod
  return true
}

const customerIsValid = ({ customer_id, name, abn, address }: { customer_id: number, name: string, abn?: number, address: string }): boolean => {
  // TODO can use zod
  return true
}