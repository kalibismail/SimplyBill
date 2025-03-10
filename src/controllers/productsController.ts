import { Request, Response } from "express";

export const getProducts = (req: Request, res: Response) => {
  res.json({
    id: 1,
    invoice_id: 1,
    description: "PVC Pipe",
    rate: 20,
    quantity: 2,
  });
};
