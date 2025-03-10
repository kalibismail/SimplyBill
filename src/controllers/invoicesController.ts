import { Request, Response } from "express";

export const getInvoices = (req: Request, res: Response) => {
  res.json({ id: 1, seller_id: 1234567891011, customer_id: 1 });
};
