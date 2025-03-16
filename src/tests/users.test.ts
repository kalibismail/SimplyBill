import request from "supertest";
import app from "../app";
import pool from "../db";

describe("POST /users/register", () => {
  beforeAll(async () => {
    const user = await pool.query("SELECT * FROM USERS WHERE email = $1", ["email@gmail.com"])
    if (user.rows.length > 0 && user.rows[0].id) {
      const userId = user.rows[0].id
      await pool.query("DELETE FROM USERS WHERE id = $1", [userId])
    }
  })

  it("should return a 201 status and a token on successful login", async () => {
    const response = await request(app).post("/users/register").send({ email: "email@gmail.com", password: "password" });
    expect(response.status).toBe(201)
    expect(response.body.token).toBeDefined();
  })

  it("should return a 400 status with an error message for missing both fields", async () => {
    const response = await request(app).post("/users/register").send({})
    expect(response.status).toBe(400)
    expect(response.body.error).toBeDefined()
  })

  it("should return a 400 status with an error message for missing password field", async () => {
    const response = await request(app).post("/users/register").send({ email: "test@gmail.com" })
    expect(response.status).toBe(400)
    expect(response.body.error).toBeDefined()
  })
  it("should return a 400 status with an error message for missing email field", async () => {
    const response = await request(app).post("/users/register").send({ password: "password" })
    expect(response.status).toBe(400)
    expect(response.body.error).toBeDefined()
  })

  it("should return a 409 status with an error message for user already existing", async () => {
    const response = await request(app).post("/users/register").send({ email: "email@gmail.com", password: "password" })
    expect(response.status).toBe(409)
    expect(response.body.error).toBeDefined()
  })
})

describe("POST /users/login ", () => {
  beforeAll(async () => {
    const user = await pool.query("SELECT * FROM USERS WHERE email = $1", ["email@gmail.com"])
    if (user.rows.length > 0 && user.rows[0].id) {
      const userId = user.rows[0].id
      await pool.query("DELETE FROM USERS WHERE id = $1", [userId])
    }
    await request(app).post("/users/register").send({ email: "email@gmail.com", password: "password" })
  })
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
      .send({ email: "email@gmail.com" });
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
      .send({ email: "email@gmail.com", password: "wrongpassword" });
    expect(response.status).toBe(401);
    expect(response.body.error).toBeDefined();
  });

  it("should return a 200 status and a user token", async () => {
    const response = await request(app)
      .post("/users/login")
      .send({ email: "email@gmail.com", password: "password" });
    console.log(response.body)
    expect(response.status).toBe(200);
    expect(response.body.token).toBeDefined();
  });
});

// jest.mock("../db", () => ({
//   __esModule: true,
//   default: {
//     query: jest.fn(),
//   },
// }));

// jest.mock("../middleware/auth", () => ({
//   validateToken: (req: any, _: Response, next: Function) => {
//     req.user = { userId: "123" }; // Ensure req.user exists
//     next();
//   },
// }));

// describe("DELETE /users/delete", () => {
//   beforeEach(() => {
//     jest.clearAllMocks();
//   });

//   it("should return a 200 status when the user is successfully deleted", async () => {
//     (pool.query as jest.Mock)
//       .mockResolvedValueOnce({ rows: [{ user_id: "123" }] }) // SELECT query
//       .mockResolvedValueOnce({}); // DELETE query

//     const response = await request(app)
//       .delete("/users/delete")
//       .set("Authorization", "Bearer mockToken"); // Ensure token is set

//     expect(response.status).toBe(200);
//     expect(response.body.message).toBe("User deleted successfully");
//   });

//   it("should return a 404 if the user does not exist", async () => {
//     (pool.query as jest.Mock).mockResolvedValueOnce({ rows: [] }); // No user found

//     const response = await request(app)
//       .delete("/users/delete")
//       .set("Authorization", "Bearer mockToken");

//     expect(response.status).toBe(404);
//     expect(response.body.error).toBe("User not found");
//   });

//   it("should return a 400 if req.user.userId is missing", async () => {
//     const response = await request(app)
//       .delete("/users/delete")
//       .set("Authorization", "Bearer mockToken");

//     expect(response.status).toBe(400);
//     expect(response.body.error).toBe("Invalid user ID");
//   });
// });

