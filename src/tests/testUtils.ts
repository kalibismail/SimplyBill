import pool from "../db";
import request from "supertest";
import app from "../app";

export const registerUser = async (email: string, password: string) => {
  const response = await request(app)
    .post("/users/register")
    .send({ email, password });
  return response.body;
};

export const loginUser = async (email: string, password: string) => {
  const response = await request(app)
    .post("/users/login")
    .send({ email, password });

  if (response.status !== 200) {
    throw new Error(`Login failed: ${response.body.error}`);
  }

  return response.body.token;
};


export const createCustomer = async (token: string, name: string, address: string, abn: string) => {
  const response = await request(app)
    .post("/customers/create")
    .set("Authorization", `Bearer ${token}`)
    .send({ name, address, abn });
  return response.body;
};

export const createSeller = async (token: string, companyName: string, address: string, abn: string) => {
  const response = await request(app)
    .post("/sellers/create")
    .set("Authorization", `Bearer ${token}`)
    .send({ companyName, address, abn });
  return response.body;
};

export const createInvoice = async (token: string, sellerId: number, customerId: number) => {
  const response = await request(app)
    .post("/invoices/create")
    .set("Authorization", `Bearer ${token}`)
    .send({ sellerId, customerId });
  return response.body;
};

export const createProduct = async (token: string, invoiceId: number, description: string, quantity: number, rate: number) => {
  const response = await request(app)
    .post("/products/create")
    .set("Authorization", `Bearer ${token}`)
    .send({ invoiceId, description, quantity, rate });
  return response.body;
};
