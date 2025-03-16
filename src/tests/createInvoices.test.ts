import request from "supertest"
import app from "../app";
import pool from "../db";

describe("POST /invoices/create", () => {
  let token: string
  let customer: any
  let seller: any
  beforeAll(async () => {
    await request(app)
      .post("/users/register")
      .send({ email: "email@gmail.com", password: "password" });
    const response = await request(app)
      .post("/users/login")
      .send({ email: "email@gmail.com", password: "password" });
    token = response.body.token;
    const sellers = await pool.query("SELECT * FROM SELLERS WHERE name = $1 AND address = $2 AND abn = $3", ["seller", "UNSW", 51824753556])
    if (sellers.rows.length === 0) {
      seller = (await request(app)
        .post("/sellers/create")
        .set("Authorization", `Bearer ${token}`)
        .send({ name: "seller", address: "UNSW", abn: 51824753556 })).body;
    } else {
      seller = sellers.rows[0]
    }
    const customers = await pool.query("SELECT * FROM CUSTOMERS WHERE name = $1 AND address = $2 AND abn = $3", ["customer", "UNSW", 51824753556])
    if (customers.rows.length === 0) {
      customer = (await request(app)
        .post("/customers/create")
        .set("Authorization", `Bearer ${token}`)
        .send({ name: "customer", address: "UNSW", abn: 51824753556 })).body;
    } else {
      customer = customers.rows[0]
    }
  })

  it("should return a 201 status and an invoices object", async () => {
    console.log(seller)
    console.log(customer)
    console.log(token)
  })
})