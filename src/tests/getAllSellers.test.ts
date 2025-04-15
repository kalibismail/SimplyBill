import request from "supertest";
import app from "../app";
import { registerUser, loginUser, createSeller } from "../tests/getTestUtils";
import pool from "../db";

describe("GET /sellers", () => {
  let token: string;
  let seller1: { id: number, name: string, address: string, abn?: number };
  let seller2: { id: number, name: string, address: string, abn?: number };

  beforeAll(async () => {
    // Register and login user
    await registerUser("seller@example.com", "password");
    token = await loginUser("seller@example.com", "password");

    // Create two test sellers
    seller1 = await createSeller(token, "Test Seller 1 Pty Ltd", "123 Seller St", 51824753556);
    seller2 = await createSeller(token, "Test Seller 2 Pty Ltd", "456 Seller Ave", 91841570529);
  });

  afterAll(async () => {
    // Clean up test sellers
    if (seller1.id) {
      await pool.query("DELETE FROM SELLERS WHERE id = $1", [seller1.id]);
    }
    if (seller2.id) {
      await pool.query("DELETE FROM SELLERS WHERE id = $1", [seller2.id]);
    }
    await pool.end();
  });

  it("should return a 200 status and all sellers for the authenticated user", async () => {
    const response = await request(app)
      .get("/sellers/all")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body.length).toBe(2);

    expect(response.body).toContainEqual(
      expect.objectContaining({
        id: seller1.id,
        name: "Test Seller 1 Pty Ltd",
        address: "123 Seller St",
        abn: "51824753556",
      })
    );
    expect(response.body).toContainEqual(
      expect.objectContaining({
        id: seller2.id,
        name: "Test Seller 2 Pty Ltd",
        address: "456 Seller Ave",
        abn: "91841570529",
      })
    );
  });

  it("should return a 404 status if no sellers exist", async () => {
    // Temporarily delete all sellers for this user
    await pool.query("DELETE FROM SELLERS WHERE id IN ($1, $2)", [seller1.id, seller2.id]);

    const response = await request(app)
      .get("/sellers/all")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(404);
    expect(response.body.error).toBe("No sellers found");

    // Recreate sellers for other tests
    seller1 = await createSeller(token, "Test Seller 1 Pty Ltd", "123 Seller St", 51824753556);
    seller2 = await createSeller(token, "Test Seller 2 Pty Ltd", "456 Seller Ave", 91841570529);
  });

  it("should return a 401 status if no authentication token is provided", async () => {
    const response = await request(app)
      .get("/sellers/all");

    expect(response.status).toBe(401);
    expect(response.body.error).toBe("Unauthorized: No token provided");
  });
});