import request from "supertest";
import app from "../app";
import { registerUser, loginUser, createSeller } from "./getTestUtils";
import pool from "../db";

describe("Seller Logo Upload & Retrieval", () => {
  let token: string;
  let sellerId: number;

  beforeAll(async () => {
    await registerUser("logo_test@example.com", "password");
    token = await loginUser("logo_test@example.com", "password");

    const seller = await createSeller(token, "Test Logo Seller", "123 Logo Street", 51824753556);
    sellerId = seller.id;
  });

  afterAll(async () => {
    await pool.query("DELETE FROM LOGOS WHERE seller_id = $1", [sellerId]);
    await pool.query("DELETE FROM SELLERS WHERE id = $1", [sellerId]);
  });

  it("should upload a seller logo successfully", async () => {
    const response = await request(app)
      .post(`/sellers/logo`)
      .query({ seller_id: sellerId })
      .set("Authorization", `Bearer ${token}`)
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

  it("should return 404 if logo not found for a seller", async () => {
    const altSeller = await createSeller(token, "NoLogo Pty Ltd", "No Street", 12345678901);
    const response = await request(app)
      .get(`/sellers/logo`)
      .query({ seller_id: altSeller.id })
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(404);
    expect(response.body.error).toBe("Logo not found");

    await pool.query("DELETE FROM SELLERS WHERE id = $1", [altSeller.id]);
  });

  it("should return 401 if no authentication token is provided", async () => {
    const response = await request(app)
      .get(`/sellers/logo`)
      .query({ seller_id: sellerId });

    expect(response.status).toBe(401);
    expect(response.body.error).toBe("Unauthorized: No token provided");
  });
});
