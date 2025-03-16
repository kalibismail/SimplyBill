import request from "supertest";
import app from "../app";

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

describe("DELETE /users/delete ", () => {
  it("should return a 400 status and an error message due to missing email", async () => {
    const response = await request(app).delete("/users/delete");
    expect(response.status).toBe(400);
    expect(response.body.error).toBeDefined();
  });

  it("should return a 404 status and an error message due to not finding user", async () => {
    const response = await request(app)
      .delete("/users/delete")
      .send({ email: "notauser@email.com" });
    expect(response.status).toBe(404);
    expect(response.body.error).toBeDefined();
  });

  it("should return a 200 status", async () => {
    const registerResponse = await request(app)
      .post("/users/register")
      .send({ email: "email@email.com", password: "password" });
    console.log(registerResponse)
    const response = await request(app)
      .delete("/users/delete")
      .send({ email: "email@email.com" });
    expect(response.status).toBe(200);
  });
});

