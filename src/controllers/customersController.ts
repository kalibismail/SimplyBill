import { Request, Response } from "express";

export const getCustomer = (req: Request, res: Response) => {
  res.json({ id: 1, name: "Kalib", address: "unsw" });
};
