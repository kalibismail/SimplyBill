import request from "supertest";
import app from "../app";
import { registerUser, loginUser, createCustomer } from "../tests/getTestUtils";
import pool from "../db";

describe("GET /customers/all", () => {
  let token: string;
  let customer1: { id: number, name: string, address: string, abn?: number };
  let customer2: { id: number, name: string, address: string, abn?: number };

  beforeAll(async () => {
    // Register and login user
    await registerUser("customer@example.com", "password");
    token = await loginUser("customer@example.com", "password");

    // Create two test customers
    customer1 = await createCustomer(token, "Test Customer 1 Pty Ltd", "123 Customer St", 51824753556);
    customer2 = await createCustomer(token, "Test Customer 2 Pty Ltd", "456 Customer Ave", 91841570529);
  });

  afterAll(async () => {
    // Clean up test customers
    if (customer1.id) {
      await pool.query("DELETE FROM CUSTOMERS WHERE id = $1", [customer1.id]);
    }
    if (customer2.id) {
      await pool.query("DELETE FROM CUSTOMERS WHERE id = $1", [customer2.id]);
    }
    await pool.end(); // Close database connection
  });

  it("should return a 200 status and all customers for the authenticated user", async () => {
    const response = await request(app)
      .get("/customers/all")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body.length).toBe(2);

    expect(response.body).toContainEqual(
      expect.objectContaining({
        id: customer1.id,
        name: "Test Customer 1 Pty Ltd",
        address: "123 Customer St",
        abn: "51824753556",
      })
    );
    expect(response.body).toContainEqual(
      expect.objectContaining({
        id: customer2.id,
        name: "Test Customer 2 Pty Ltd",
        address: "456 Customer Ave",
        abn: "91841570529",
      })
    );
  });

  it("should return a 404 status if no customers exist", async () => {
    // Temporarily delete all customers for this user
    await pool.query("DELETE FROM CUSTOMERS WHERE id IN ($1, $2)", [customer1.id, customer2.id]);

    const response = await request(app)
      .get("/customers/all")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(404);
    expect(response.body.error).toBe("No customers found");

    // Recreate customers for other tests
    customer1 = await createCustomer(token, "Test Customer 1 Pty Ltd", "123 Customer St", 51824753556);
    customer2 = await createCustomer(token, "Test Customer 2 Pty Ltd", "456 Customer Ave", 91841570529);
  });

  it("should return a 401 status if no authentication token is provided", async () => {
    const response = await request(app)
      .get("/customers/all");

    expect(response.status).toBe(401);
    expect(response.body.error).toBe("Unauthorized: No token provided");
  });
});