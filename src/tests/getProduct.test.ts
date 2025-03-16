import request from "supertest";
import app from "../app";
import { registerUser, loginUser, createSeller, createCustomer, createInvoice, createProduct } from "../tests/getTestUtils";
import pool from "../db";

jest.setTimeout(80000); // 80 seconds timeout for long-running tests

describe("GET /products", () => {
  let token: string;
  let invoiceId: number;
  let productId: number;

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

    productId = await createProduct(token, invoiceId, "Test Product", 10, 100);
    console.log("Product created successfully with ID:", productId);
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
      .get("/products")
      .set("Authorization", `Bearer ${token}`)
      .query({});

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Invalid or missing invoice_id or product_id");
  });

  it("should return a 400 status for invalid invoice_id or product_id format", async () => {
    const response = await request(app)
      .get("/products")
      .set("Authorization", `Bearer ${token}`)
      .query({ invoice_id: "invalid-invoice", product_id: "invalid-product" });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Invalid or missing invoice_id or product_id");
  });

  it("should return a 404 status if product does not exist", async () => {
    const response = await request(app)
      .get("/products")
      .set("Authorization", `Bearer ${token}`)
      .query({ invoice_id: 999999, product_id: 999999 });

    expect(response.status).toBe(404);
    expect(response.body.error).toBe("Product not found");
  });

  it("should return a 200 status and the product details using invoice_id and product_id", async () => {
    const response = await request(app)
      .get("/products")
      .set("Authorization", `Bearer ${token}`)
      .query({ invoice_id: invoiceId, product_id: productId });

    expect(response.status).toBe(200);
    expect(response.body.productJsonString).toBeDefined();

    const productData = JSON.parse(response.body.productJsonString);

    expect(productData.invoice_id).toBe(invoiceId);
    expect(productData.product_id).toBe(productId);
    expect(productData.description).toBe("Test Product");
    expect(productData.quantity).toBe(10);
    expect(productData.rate).toBe(100);
  });

  it("should return a 401 status if no authentication token is provided", async () => {
    const response = await request(app)
      .get("/products")
      .query({ invoice_id: invoiceId, product_id: productId });

    expect(response.status).toBe(401);
    expect(response.body.error).toBe("Unauthorized: No token provided");
  });
});
