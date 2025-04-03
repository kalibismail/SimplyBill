import request from "supertest";
import app from "../app";
import { registerUser, loginUser, createSeller } from "./getTestUtils";
import pool from "../db";

describe("Seller Logo Upload & Retrieval", () => {
  let token: string;
  let sellerId: number;
  let  altSellerId: number;

  beforeAll(async () => {
    await registerUser("logo_test@example.com", "password");
    token = await loginUser("logo_test@example.com", "password");
    await pool.query("DELETE FROM SELLERS WHERE abn = $1", ['51824753556']);
    const seller = await createSeller(token, "Test Logo Seller", "123 Logo Street", 51824753556);
    sellerId = seller.id;
    const testABN = 91841570529;
    await pool.query("DELETE FROM SELLERS WHERE abn = $1", [testABN]);
    const altSeller = await createSeller(token, "NoLogo Pty Ltd", "No Street", testABN);
    altSellerId = altSeller.id;
  });

  afterAll(async () => {
    await pool.query("DELETE FROM LOGOS WHERE seller_id = $1", [sellerId]);
    await pool.query("DELETE FROM SELLERS WHERE id = $1", [sellerId]);
    await pool.query("DELETE FROM SELLERS WHERE id = $1", [altSellerId]);
  });

  it("should upload a seller logo successfully", async () => {
    const response = await request(app)
      .post(`/sellers/logo`)
      .set("Authorization", `Bearer ${token}`)
      .field("seller_id", sellerId.toString())
      .attach("logo", Buffer.from([0x89, 0x50, 0x4E, 0x47]), {
        filename: "logo.png",
        contentType: "image/png"
      });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Logo uploaded successfully");
  });

  it("should retrieve the uploaded seller logo", async () => {
    const response = await request(app)
      .get(`/sellers/logo`)
      .query({ seller_id: sellerId })
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toBe("image/png");
    expect(response.body.length).toBeGreaterThan(0);
  });

  it("should return 404 if seller not found ", async () => {
    const response = await request(app)
      .get(`/sellers/logo`)
      .query({ seller_id: "55000"})
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(404);
    expect(response.body.error).toBe("Seller not found or unauthorized");
  });

  it("should return 404 if Logo not found", async () => {
    const response = await request(app)
      .get(`/sellers/logo`)
      .query({ seller_id: altSellerId })
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(404);
    expect(response.body.error).toBe("Logo not found");
  });

  it("should return 401 if no authentication token is provided", async () => {
    const response = await request(app)
      .get(`/sellers/logo`)
      .query({ seller_id: sellerId.toString() });

    expect(response.status).toBe(401);
    expect(response.body.error).toBe("Unauthorized: No token provided");
  });
});
