import { Request, Response } from "express";

export const getSeller = (req: Request, res: Response) => {
  res.json({ abn: 1234567891011, name: "Kalib", address: "unsw" });
};
