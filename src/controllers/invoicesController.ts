import { Request, Response } from "express";
import { AuthenticatedRequest } from "./usersController";
import pool from "../db";
import { customerIsValid, sellerIsValid } from "../helpers";

// export const getInvoices = (req: AuthenticatedRequest, res: Response) => {
//   res.json({ id: 1, seller_id: 1234567891011, customer_id: 1 });
// };

export const getInvoices = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { invoice_id } = req.params;
    const userId = req.user?.userId;

    // Validate invoice_id
    if (!invoice_id || isNaN(Number(invoice_id))) {
      res.status(400).json({ error: "Invalid or missing invoice_id" });
      return;
    }

    // Query to get invoice details
    const invoiceQuery = `
      SELECT
        i.id AS invoice_id,
        s.name AS seller_name,
        s.address AS seller_address,
        s.abn AS seller_abn,
        c.id AS customer_id,
        c.name AS customer_name,
        c.address AS customer_address,
        c.abn AS customer_abn
      FROM INVOICES i
      INNER JOIN SELLERS s ON i.seller_id = s.id
      INNER JOIN CUSTOMERS c ON i.customer_id = c.id
      WHERE i.id = $1 AND s.user_id = $2
    `;

    const result = await pool.query(invoiceQuery, [invoice_id, userId]);

    if (result.rows.length === 0) {
      res.status(404).json({ error: "Invoice not found" });
      return;
    }

    const invoice = result.rows[0];

    res.status(200).json({
      invoiceJsonString: JSON.stringify({
        invoice_id: invoice.invoice_id,
        sellerDetails: {
          companyName: invoice.seller_name,
          address: invoice.seller_address,
          abn: invoice.seller_abn,
        },
        customerDetails: {
          customer_id: invoice.customer_id,
          companyName: invoice.customer_name,
          address: invoice.customer_address,
          abn: invoice.customer_abn,
        },
      }),
    });

  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "An error occurred while getting the invoice" });
  }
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
