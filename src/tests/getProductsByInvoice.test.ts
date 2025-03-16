import request from "supertest";
import app from "../app";
import { registerUser, loginUser, createSeller, createCustomer, createInvoice, createProduct } from "../tests/getTestUtils";
import pool from "../db";

jest.setTimeout(80000); // 80 seconds timeout for long-running tests

describe("GET /invoice-products", () => {
  let token: string;
  let invoiceId: number;
  let productIds: number[] = [];

  beforeAll(async () => {
    console.log("Clearing database before test...");
    await pool.query("DELETE FROM PRODUCTS");
    await pool.query("DELETE FROM INVOICES");
    await pool.query("DELETE FROM CUSTOMERS");
    await pool.query("DELETE FROM SELLERS");
    await pool.query("DELETE FROM USERS");

    console.log("Database cleared.");

    await registerUser("seller@example.com", "password");
    token = await loginUser("seller@example.com", "password");

    const sellerId = await createSeller(token, "Test Seller Pty Ltd", "123 Seller St", "51824753556");

    const customerId = await createCustomer(token, "Test Customer Pty Ltd", "456 Customer St", "91841570529");

    invoiceId = await createInvoice(token, sellerId, customerId);
    console.log("Invoice created successfully with ID:", invoiceId);

    productIds.push(await createProduct(token, invoiceId, "Laptop", 1, 1200));
    productIds.push(await createProduct(token, invoiceId, "Mouse", 2, 20));
    productIds.push(await createProduct(token, invoiceId, "Keyboard", 1, 50));

    console.log("Products created successfully with IDs:", productIds);
  });

  afterAll(async () => {
    console.log("Clearing database after all tests...");
    await pool.query("DELETE FROM PRODUCTS");
    await pool.query("DELETE FROM INVOICES");
    await pool.query("DELETE FROM CUSTOMERS");
    await pool.query("DELETE FROM SELLERS");
    await pool.query("DELETE FROM USERS");
    await pool.end();
    console.log("Database cleared and connection closed.");
  });

  it("should return a 400 status due to missing parameters", async () => {
    const response = await request(app)
      .get("/products/:invoice_id")
      .set("Authorization", `Bearer ${token}`)
      .query({});

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Invalid or missing invoice_id");
  });

  it("should return a 400 status for invalid invoice_id format", async () => {
    const response = await request(app)
      .get("/products/:invoice_id")
      .set("Authorization", `Bearer ${token}`)
      .query({ invoice_id: "invalid-invoice" });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Invalid or missing invoice_id");
  });

  it("should return a 404 status if no products exist for the invoice", async () => {
    const response = await request(app)
      .get("/products/:invoice_id")
      .set("Authorization", `Bearer ${token}`)
      .query({ invoice_id: 999999 });

    expect(response.status).toBe(404);
    expect(response.body.error).toBe("Products not found");
  });

  it("should return a 200 status and all products for the given invoice_id", async () => {
    const response = await request(app)
      .get("/products/:invoice_id")
      .set("Authorization", `Bearer ${token}`)
      .query({ invoice_id: invoiceId });

    expect(response.status).toBe(200);
    expect(response.body.productArrayJsonString).toBeDefined();

    const products = JSON.parse(response.body.productArrayJsonString);

    expect(products.length).toBe(3);

    expect(products[0].invoice_id).toBe(invoiceId);
    expect(products[1].invoice_id).toBe(invoiceId);
    expect(products[2].invoice_id).toBe(invoiceId);
  });

  it("should return a 401 status if no authentication token is provided", async () => {
    const response = await request(app)
    .get("/products/:invoice_id")
      .query({ invoice_id: invoiceId });

    expect(response.status).toBe(401);
    expect(response.body.error).toBe("Unauthorized: No token provided");
  });
});
