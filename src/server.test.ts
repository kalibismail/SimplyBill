import request from "supertest";
import { createServer, Server } from "http";
import app from "./server";
const TEST_PORT = 3001;

let server: Server;

beforeAll(() => {
  server = createServer(app);
  server.listen(TEST_PORT);
});

afterAll(() => {
  server.close();
});

describe("GET /", () => {
  it("should return a 200 status and a hello message", async () => {
    const response = await request(app).get("/");
    expect(response.status).toBe(200);
    expect(response.text).toBe("Hello, TypeScript Express server!");
  });
});
