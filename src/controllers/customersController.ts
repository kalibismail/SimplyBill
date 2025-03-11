import { Request, Response } from "express";
import pool from "../db";

export const getCustomer = (req: Request, res: Response) => {
  res.json({ id: 1, name: "Kalib", address: "unsw" });
};

export const createCustomer = async (req: Request, res: Response) => {
  const client = await pool.query(
    "INSERT INTO CUSTOMERS (name, address) VALUES ($1, $2)",
    ["kalib", "unsw"]
  );
  console.log(client);
  res.json("test");
};
