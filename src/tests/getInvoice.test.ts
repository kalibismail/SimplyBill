import request from "supertest";
import app from "../app";
import { registerUser, loginUser, createSeller, createCustomer, createInvoice } from "../tests/getTestUtils";
import pool from "../db";
jest.setTimeout(80000); // 20 seconds timeout for long-running tests

describe("GET /invoices", () => {
  let token: string;
  let invoiceId: number;

  beforeAll(async () => {
    await registerUser("seller@example.com", "password");
    token = await loginUser("seller@example.com", "password");

    const sellerId = await createSeller(token, "Test Seller Pty Ltd", "123 Seller St", "51824753556");

    const customerId = await createCustomer(token, "Test Customer Pty Ltd", "456 Customer St", "91841570529");

    invoiceId = await createInvoice(token, sellerId, customerId);
    console.log("InvoiceID : ", invoiceId);
  });

  afterAll(async () => {
    await pool.query("DELETE FROM PRODUCTS");
    await pool.query("DELETE FROM INVOICES");
    await pool.query("DELETE FROM CUSTOMERS");
    await pool.query("DELETE FROM SELLERS");
    await pool.query("DELETE FROM USERS");
  });

  it("should return a 400 status due to missing parameters", async () => {
    const response = await request(app)
      .get("/invoices")
      .set("Authorization", `Bearer ${token}`)
      .query({});
    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Invalid or missing invoice_id");
  });


  it("should return a 404 status if invoice does not exist", async () => {
    const response = await request(app)
      .get("/invoices")
      .set("Authorization", `Bearer ${token}`)
      .query({ invoice_id: "999999" });
    expect(response.status).toBe(404);
    expect(response.body.error).toBe("Invoice not found");
  });

  it("should return a 200 status and the invoice details using invoice_id", async () => {
    const response = await request(app)
      .get("/invoices")
      .set("Authorization", `Bearer ${token}`)
      .query({ invoice_id: invoiceId });
    expect(response.status).toBe(200);
    expect(response.body.invoiceJsonString).toBeDefined();

    const invoiceData = JSON.parse(response.body.invoiceJsonString);

    expect(invoiceData.invoice_id).toBe(invoiceId);
    expect(invoiceData.sellerDetails.name).toBe("Test Seller Pty Ltd");
    expect(invoiceData.sellerDetails.address).toBe("123 Seller St");


    expect(typeof invoiceData.sellerDetails.abn).toBe("string");
    expect(invoiceData.sellerDetails.abn).toBe("51824753556");

    expect(invoiceData.customerDetails.name).toBe("Test Customer Pty Ltd");
    expect(invoiceData.customerDetails.address).toBe("456 Customer St");

    expect(typeof invoiceData.customerDetails.abn).toBe("string");
    expect(invoiceData.customerDetails.abn).toBe("91841570529");
  });

  it("should return a 401 status if no authentication token is provided", async () => {
    const response = await request(app)
      .get("/invoices")
      .query({ invoice_id: invoiceId });
    expect(response.status).toBe(401);
    expect(response.body.error).toBe("Unauthorized: No token provided");
  });
});
