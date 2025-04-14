import request from "supertest";
import app from "../app";
import { registerUser, loginUser, createSeller, createCustomer, createInvoice, createProduct } from "../tests/getTestUtils";
import pool from "../db";

jest.setTimeout(10000);

describe("GET /invoices/all", () => {
  let token: string;
  let seller: { id: number, name: string, address: string, abn: number };
  let customer1: { id: number, name: string, address: string, abn?: number };
  let customer2: { id: number, name: string, address: string, abn?: number };
  let invoice1Id: number;
  let invoice2Id: number;
  let product1Id: number;
  let product2Id: number;

  beforeAll(async () => {
    await registerUser("user@example.com", "password");
    token = await loginUser("user@example.com", "password");

    seller = await createSeller(token, "Test Seller Pty Ltd", "123 Seller St", 51824753556);
    customer1 = await createCustomer(token, "Test Customer 1 Pty Ltd", "123 Customer St", 91841570529);
    customer2 = await createCustomer(token, "Test Customer 2 Pty Ltd", "456 Customer Ave", 46002510054);

    invoice1Id = await createInvoice(token, seller, customer1);
    invoice2Id = await createInvoice(token, seller, customer2);

    product1Id = await createProduct(token, invoice1Id, "Laptop", 1, 1200);
    product2Id = await createProduct(token, invoice1Id, "Mouse", 2, 20);
  }, 15000);

  afterAll(async () => {
    await pool.query("DELETE FROM PRODUCTS WHERE invoice_id IN ($1, $2)", [invoice1Id, invoice2Id]);
    await pool.query("DELETE FROM INVOICES WHERE id IN ($1, $2)", [invoice1Id, invoice2Id]);
    await pool.query("DELETE FROM CUSTOMERS WHERE id IN ($1, $2)", [customer1.id, customer2.id]);
    await pool.query("DELETE FROM SELLERS WHERE id = $1", [seller.id]);
  });

  it("should return a 200 status and all invoices with products for the authenticated user", async () => {
    const response = await request(app)
      .get("/invoices/all")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body.length).toBe(2);

    expect(response.body).toContainEqual(
      expect.objectContaining({
        invoice_id: invoice1Id,
        sellerDetails: expect.objectContaining({
          id: seller.id,
          name: "Test Seller Pty Ltd",
          address: "123 Seller St",
          abn: "51824753556",
        }),
        customerDetails: expect.objectContaining({
          id: customer1.id,
          name: "Test Customer 1 Pty Ltd",
          address: "123 Customer St",
          abn: "91841570529",
        }),
        products: expect.arrayContaining([
          expect.objectContaining({
            product_id: product1Id,
            description: "Laptop",
            quantity: 1,
            rate: 1200,
          }),
          expect.objectContaining({
            product_id: product2Id,
            description: "Mouse",
            quantity: 2,
            rate: 20,
          }),
        ]),
      })
    );
    expect(response.body).toContainEqual(
      expect.objectContaining({
        invoice_id: invoice2Id,
        sellerDetails: expect.objectContaining({
          id: seller.id,
          name: "Test Seller Pty Ltd",
          address: "123 Seller St",
          abn: "51824753556",
        }),
        customerDetails: expect.objectContaining({
          id: customer2.id,
          name: "Test Customer 2 Pty Ltd",
          address: "456 Customer Ave",
          abn: "46002510054",
        }),
        products: expect.arrayContaining([]),
      })
    );
  });

  it("should return a 404 status if no invoices exist", async () => {
    await pool.query("DELETE FROM PRODUCTS WHERE invoice_id IN ($1, $2)", [invoice1Id, invoice2Id]);
    await pool.query("DELETE FROM INVOICES WHERE id IN ($1, $2)", [invoice1Id, invoice2Id]);

    const response = await request(app)
      .get("/invoices/all")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(404);
    expect(response.body.error).toBe("No invoices found");

    invoice1Id = await createInvoice(token, seller, customer1);
    invoice2Id = await createInvoice(token, seller, customer2);
    product1Id = await createProduct(token, invoice1Id, "Laptop", 1, 1200);
    product2Id = await createProduct(token, invoice1Id, "Mouse", 2, 20);
  });

  it("should return a 401 status if no authentication token is provided", async () => {
    const response = await request(app)
      .get("/invoices/all");

    expect(response.status).toBe(401);
    expect(response.body.error).toBe("Unauthorized: No token provided");
  });
});