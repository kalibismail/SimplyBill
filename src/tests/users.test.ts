import request from "supertest";
import app from "../app";
import pool from "../db";



describe("POST /users/login ", () => {
  it("should return a 400 status and an error message due to missing email", async () => {
    const response = await request(app)
      .post("/users/login")
      .send({ password: "wrongpassword" });
    expect(response.status).toBe(400);
    expect(response.body.error).toBeDefined();
  });

  it("should return a 400 status and an error message due to missing password", async () => {
    const response = await request(app)
      .post("/users/login")
      .send({ email: "email@email.com" });
    expect(response.status).toBe(400);
    expect(response.body.error).toBeDefined();
  });

  it("should return a 400 status and an error message due to missing fields", async () => {
    const response = await request(app).post("/users/login").send({});
    expect(response.status).toBe(400);
    expect(response.body.error).toBeDefined();
  });
  it("should return a 401 status and an error message", async () => {
    const response = await request(app)
      .post("/users/login")
      .send({ email: "email@email.com", password: "wrongpassword" });
    expect(response.status).toBe(401);
    expect(response.body.error).toBeDefined();
  });

  it("should return a 200 status and a user token", async () => {
    const response = await request(app)
      .post("/users/login")
      .send({ email: "email@email.com", password: "password" });
    expect(response.status).toBe(200);
    expect(response.body.token).toBeDefined();
  });
});

jest.mock("../db", () => ({
  __esModule: true,
  default: {
    query: jest.fn(),
  },
}));

jest.mock("../middleware/auth", () => ({
  validateToken: (req: any, _: Response, next: Function) => {
    req.user = { userId: "123" }; // Ensure req.user exists
    next();
  },
}));

describe("DELETE /users/delete", () => {
  beforeEach(() => {
      jest.clearAllMocks();
  });

  it("should return a 200 status when the user is successfully deleted", async () => {
      (pool.query as jest.Mock)
          .mockResolvedValueOnce({ rows: [{ user_id: "123" }] }) // SELECT query
          .mockResolvedValueOnce({}); // DELETE query

      const response = await request(app)
          .delete("/users/delete")
          .set("Authorization", "Bearer mockToken"); // Ensure token is set

      expect(response.status).toBe(200);
      expect(response.body.message).toBe("User deleted successfully");
  });

  it("should return a 404 if the user does not exist", async () => {
      (pool.query as jest.Mock).mockResolvedValueOnce({ rows: [] }); // No user found

      const response = await request(app)
          .delete("/users/delete")
          .set("Authorization", "Bearer mockToken");

      expect(response.status).toBe(404);
      expect(response.body.error).toBe("User not found");
  });

  it("should return a 400 if req.user.userId is missing", async () => {
      jest.mock("../middleware/auth", () => ({
          validateToken: jest.fn((req: any, _: Response, next: Function) => {
              req.user = {}; // Simulate missing userId
              next();
          }),
      }));

      const response = await request(app)
          .delete("/users/delete")
          .set("Authorization", "Bearer mockToken");

      expect(response.status).toBe(400);
      expect(response.body.error).toBe("Invalid user ID");
  });
});

