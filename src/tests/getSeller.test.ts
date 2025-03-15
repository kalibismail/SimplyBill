import request from "supertest";
import app from "../app";
import { registerUser, loginUser, createSeller } from "../tests/testUtils";
import pool from "../db";

describe("GET /sellers", () => {
  let token: string;
  let seller: { name: string; address: string; abn: string };

  beforeAll(async () => {
    // Register and login user
    await registerUser("seller@example.com", "password");
    token = await loginUser("seller@example.com", "password");

    // Create a seller under this user with a valid ABN
    seller = await createSeller(token, "Test Seller Pty Ltd", "123 Seller St", "51824753556");
  });

  afterAll(async () => {
    if (seller) {
      await pool.query("DELETE FROM SELLERS WHERE abn = $1", [seller.abn]);
    }
  });

  it("should return a 400 status due to missing parameters", async () => {
    const response = await request(app)
      .get("/sellers")
      .set("Authorization", `Bearer ${token}`)
      .send();
    expect(response.status).toBe(400);
    expect(response.body.error).toBeDefined();
  });

  it("should return a 404 status if seller does not exist", async () => {
    const response = await request(app)
      .get("/sellers")
      .set("Authorization", `Bearer ${token}`)
      .send({ abn: "00000000000" }); // Invalid ABN
    expect(response.status).toBe(404);
    expect(response.body.error).toBe("Seller not found");
  });

  it("should return a 200 status and the seller details using ABN", async () => {
    const response = await request(app)
      .get("/sellers")
      .set("Authorization", `Bearer ${token}`)
      .send({ abn: seller.abn });
    expect(response.status).toBe(200);
    expect(response.body.sellerJsonString).toBeDefined();
    const sellerData = JSON.parse(response.body.sellerJsonString);
    expect(sellerData.abn).toBe(seller.abn);
    expect(sellerData.name).toBe(seller.name);
    expect(sellerData.address).toBe(seller.address);
  });

  it("should return a 200 status and the seller details using company name", async () => {
    const response = await request(app)
      .get("/sellers")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: seller.name });
    expect(response.status).toBe(200);
    expect(response.body.sellerJsonString).toBeDefined();
    const sellerData = JSON.parse(response.body.sellerJsonString);
    expect(sellerData.abn).toBe(seller.abn);
    expect(sellerData.name).toBe(seller.name);
    expect(sellerData.address).toBe(seller.address);
  });

  it("should return a 401 status if no authentication token is provided", async () => {
    const response = await request(app)
      .get("/sellers")
      .send({ abn: seller.abn });
    expect(response.status).toBe(401);
    expect(response.body.error).toBe("Unauthorized: No token provided");
  });
});
