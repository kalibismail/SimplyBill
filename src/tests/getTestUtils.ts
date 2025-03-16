/**
 * This file contains helper functions for testing GET functions API endpoints using Supertest.
 * It provides utility functions for user authentication, customer and seller creation,
 * invoice generation, and product creation, ensuring API endpoints work correctly.
 */

import request from "supertest";
import app from "../app";

/**
 * Registers a new user with the given email and password.
 * Returns the response body containing user details.
 */
export const registerUser = async (email: string, password: string) => {
  const response = await request(app)
    .post("/users/register")
    .send({ email, password });
  return response.body;
};

/**
 * Logs in a user and retrieves the authentication token.
 * Throws an error if login fails.
 */
export const loginUser = async (email: string, password: string) => {
  const response = await request(app)
    .post("/users/login")
    .send({ email, password });

  if (response.status !== 200) {
    throw new Error(`Login failed: ${response.body.error}`);
  }

  return response.body.token;
};

/**
 * Creates a new customer with the provided details.
 * Requires authentication via token.
 * Returns the customer ID.
 */
export const createCustomer = async (token: string, name: string, address: string, abn: string) => {
  const response = await request(app)
    .post("/customers/create")
    .set("Authorization", `Bearer ${token}`)
    .send({ name, address, abn });

  if (response.status !== 201) {
    console.error("customer creation failed:", response.body.error);
    throw new Error(`customer creation failed: ${response.body.error}`);
  }
  return response.body.customer_id;
};

/**
 * Creates a new seller with the provided details.
 * Requires authentication via token.
 * Returns the seller ID.
 */
export const createSeller = async (token: string, name: string, address: string, abn: string) => {
  const response = await request(app)
    .post("/sellers/create")
    .set("Authorization", `Bearer ${token}`)
    .send({ name, address, abn });

  if (response.status !== 201) {
    console.error("Seller creation failed:", response.body.error);
    throw new Error(`Seller creation failed: ${response.body.error}`);
  }
  console.log(response.body)
  return response.body.seller_id ?? response.body.id;
};

/**
 * Creates an invoice for a seller and a customer.
 * Requires authentication via token.
 * Returns the invoice ID.
 */
export const createInvoice = async (token: string, sellerId: number, customerId: number) => {
  console.log(`Creating invoice for Seller ID: ${sellerId}, Customer ID: ${customerId}`);

  const response = await request(app)
    .post("/invoices/create")
    .set("Authorization", `Bearer ${token}`)
    .send({
      seller: { seller_id: sellerId },
      customer: { customer_id: customerId },
    });

  if (response.status !== 201) {
    console.error("Invoice creation failed:", response.body.error);
    throw new Error(`Invoice creation failed: ${response.body.error}`);
  }

  return response.body.invoice_id;
};

/**
 * Creates a new product and links it to an invoice.
 * Requires authentication via token.
 * Returns the product ID.
 */
export const createProduct = async (
  token: string,
  invoiceId: number,
  description: string,
  quantity: number,
  rate: number
) => {
  console.log("Creating product...");

  const response = await request(app)
    .post("/products/create")
    .set("Authorization", `Bearer ${token}`)
    .send({ invoice_id: invoiceId, description, quantity, rate });

  console.log("createProduct - Response Status:", response.status);
  console.log("createProduct - Response Body:", response.body);

  if (response.status !== 201) {
    throw new Error(`Product creation failed: ${response.body.error}`);
  }

  return response.body.product_id;
};

