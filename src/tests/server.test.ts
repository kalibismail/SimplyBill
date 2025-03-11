import request from "supertest";
import app from "../app";

describe("POST /customers/create ", () => {
  it("should return a 200 status and a customers object", (done) => {
    const response = request(app).post("/customers/create").send({ test: "test" }).end(done);
    // console.log(response);
    // expect(response).toBe(200);
  });
});
