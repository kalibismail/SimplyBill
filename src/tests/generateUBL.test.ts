import request from "supertest";
import app from "../app";
import pool from "../db";
jest.setTimeout(20000);

describe("GET /invoices/:invoice_id/generate", () => {
  let token: string;
  let customer: { id: number; name: string; address: string; abn?: number };
  let seller: { id: number; name: string; address: string; abn: number };
  let invoice: {
    invoice_id: number;
    sellerDetails: { id: number; name: string; address: string; abn: number };
    customerDetails: { id: number; name: string; address: string; abn?: number };
  };
  let productIds: number[] = []; // Track product IDs for cleanup

  beforeAll(async () => {
    try {
      // Clean up all relevant tables before starting
      console.log("Cleaning up existing data...");
      await pool.query("DELETE FROM products WHERE invoice_id IN (SELECT invoice_id FROM invoices)");
      await pool.query("DELETE FROM invoices");
      await pool.query("DELETE FROM customers WHERE abn = $1", [51824753556]);
      await pool.query("DELETE FROM sellers WHERE abn = $1", [51824753556]);
      await pool.query("DELETE FROM users WHERE email = $1", ["abc@def.ghi"]);

      // Register or login user
      console.log("Registering or logging in user...");
      const registerRes = await request(app)
        .post("/users/register")
        .send({ email: "abc@def.ghi", password: "password" });

      if (registerRes.body.error) {
        console.log("Registration failed:", registerRes.body.error);
        if (registerRes.body.error.includes("already exists")) {
          console.log("User already exists, attempting login...");
          const loginRes = await request(app)
            .post("/users/login")
            .send({ email: "abc@def.ghi", password: "password" });
          if (loginRes.body.error) {
            throw new Error(`Login failed: ${loginRes.body.error}`);
          }
          token = loginRes.body.token;
        } else {
          throw new Error(`Unexpected registration error: ${registerRes.body.error}`);
        }
      } else {
        token = registerRes.body.token;
      }

      console.log("Token acquired:", token);

      // Create seller
      console.log("Creating seller...");
      const sellerRes = await request(app)
        .post("/sellers/create")
        .set("Authorization", `Bearer ${token}`)
        .send({ name: "name", address: "address", abn: 51824753556 });
      if (sellerRes.body.error) {
        throw new Error(`Seller creation failed: ${sellerRes.body.error}`);
      }
      seller = sellerRes.body;
      console.log("Seller created:", seller);

      // Create customer
      console.log("Creating customer...");
      const customerRes = await request(app)
        .post("/customers/create")
        .set("Authorization", `Bearer ${token}`)
        .send({ name: "name", address: "address", abn: 51824753556 });
      if (customerRes.body.error) {
        throw new Error(`Customer creation failed: ${customerRes.body.error}`);
      }
      customer = customerRes.body;
      console.log("Customer created:", customer);

      // Create invoice
      console.log("Creating invoice...");
      const invoiceRes = await request(app)
        .post("/invoices/create")
        .set("Authorization", `Bearer ${token}`)
        .send({ seller, customer });
      if (invoiceRes.body.error) {
        throw new Error(`Invoice creation failed: ${invoiceRes.body.error}`);
      }
      invoice = invoiceRes.body;
      console.log("Invoice created:", invoice);

      // Create products
      console.log("Creating products...");
      const products = [
        { invoice_id: invoice.invoice_id, description: "KEYBOARD", rate: 135, quantity: 2 },
        { invoice_id: invoice.invoice_id, description: "MOUSE", rate: 160, quantity: 1 },
        { invoice_id: invoice.invoice_id, description: "MONITOR", rate: 400, quantity: 3 },
      ];

      for (const product of products) {
        const productRes = await request(app)
          .post("/products/create")
          .set("Authorization", `Bearer ${token}`)
          .send(product);
        if (productRes.body.error) {
          throw new Error(`Product creation failed: ${productRes.body.error}`);
        }
        productIds.push(productRes.body.id); // Assuming the response includes an ID
      }
      console.log("Products created, IDs:", productIds);

    } catch (error: unknown) {
      console.error("Setup failed:", error instanceof Error ? error.message : String(error));
      throw error;
    }
  });

  afterAll(async () => {
    try {
      console.log("Cleaning up database...");
      if (productIds.length) {
        await pool.query("DELETE FROM products WHERE id = ANY($1)", [productIds]);
      }
      if (invoice?.invoice_id) {
        await pool.query("DELETE FROM invoices WHERE invoice_id = $1", [invoice.invoice_id]);
      }
      if (customer?.id) {
        await pool.query("DELETE FROM customers WHERE id = $1", [customer.id]);
      }
      if (seller?.id) {
        await pool.query("DELETE FROM sellers WHERE id = $1", [seller.id]);
      }
      await pool.query("DELETE FROM users WHERE email = $1", ["abc@def.ghi"]);
      console.log("Cleanup complete.");
    } catch (error: unknown) {
      console.error("Cleanup failed:", error instanceof Error ? error.message : String(error));
    } finally {
      await pool.end(); // Ensure the database connection is closed
    }
  });

  it("should return 200 code and create a ubl invoice", async () => {
    const response = await request(app)
      .get(`/invoices/${invoice.invoice_id}/generate`)
      .set("Authorization", `Bearer ${token}`);
    console.log("Response status (200 test):", response.status);
    console.log("Response body (200 test):", response.body);
    expect(response.status).toBe(200);
    expect(response.body.invoiceUBLString).toBeDefined();
  });

  it("should return 400 code and an error message due to invalid invoice_id", async () => {
    const response = await request(app)
      .get("/invoices/99999/generate")
      .set("Authorization", `Bearer ${token}`);
    console.log("Response status (400 test):", response.status);
    console.log("Response body (400 test):", response.body);
    expect(response.status).toBe(400);
    expect(response.body.error).toBeDefined();
  });
});