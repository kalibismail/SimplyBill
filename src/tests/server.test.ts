import request from "supertest";
import { createServer, Server } from "http";
import app from "../app";
const TEST_PORT = 3001;

let server: Server;

beforeAll(() => {
  server = createServer(app);
  server.listen(TEST_PORT);
});

afterAll(() => {
  server.close();
});

describe("POST /customers/create ", () => {
  it("should return a 200 status and a customers object", async () => {
    const response = await request(app)
      .post("/customers/create")
      .send({ test: "this is a test" });
    expect(response.status).toBe(200);
  });
});
