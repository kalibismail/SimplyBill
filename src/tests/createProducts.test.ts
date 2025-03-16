import request from "supertest"
import app from "../app"
import pool from "../db"

describe("POST /products/create", () => {
  let token: string
  let customer: any
  let seller: any
  let invoice_id: number
  beforeAll(async () => {
    await request(app)
      .post("/users/register")
      .send({ email: "email@gmail.com", password: "password" });
    const user = await request(app)
      .post("/users/login")
      .send({ email: "email@gmail.com", password: "password" });

    token = user.body.token;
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

    invoice_id = (await request(app).post("/invoices/create")
      .set("Authorization", `Bearer ${token}`)
      .send({ seller, customer })).body.invoice_id
  })
  it("should return a 201 status and a products object", async () => {
    const response = await request(app)
      .post("/products/create")
      .set('Authorization', `Bearer ${token}`)
      .send({ invoice_id: invoice_id, description: "PVC PIPE", rate: 15, quantity: 3 })
    expect(response.status).toBe(201)
    expect(response.body.product_id).toBeDefined()
    expect(response.body.invoice_id).toBeDefined()
    expect(response.body.description).toBeDefined()
    expect(response.body.rate).toBeDefined()
    expect(response.body.quantity).toBeDefined()
  })

  it("should return a 400 status and an error message due to missing invoice_id", async () => {
    const response = await request(app)
      .post("/products/create")
      .set('Authorization', `Bearer ${token}`)
      .send({ description: "PVC PIPE", rate: 15, quantity: 3 })
    expect(response.status).toBe(400)
    expect(response.body.error).toBeDefined()
  })

  it("should return a 400 status and an error message due to missing description", async () => {
    const response = await request(app)
      .post("/products/create")
      .set('Authorization', `Bearer ${token}`)
      .send({ invoice_id: invoice_id, rate: 15, quantity: 3 })
    expect(response.status).toBe(400)
    expect(response.body.error).toBeDefined()
  })

  it("should return a 400 status and an error message due to missing rate", async () => {
    const response = await request(app)
      .post("/products/create")
      .set('Authorization', `Bearer ${token}`)
      .send({ invoice_id: invoice_id, description: "PVC PIPE", quantity: 3 })
    expect(response.status).toBe(400)
    expect(response.body.error).toBeDefined()
  })

  it("should return a 400 status and an error message due to missing quantity", async () => {
    const response = await request(app)
      .post("/products/create")
      .set('Authorization', `Bearer ${token}`)
      .send({ invoice_id: invoice_id, description: "PVC PIPE", rate: 15 })
    expect(response.status).toBe(400)
    expect(response.body.error).toBeDefined()
  })

  it("should return a 400 status and an error message due to invalid invoice_id", async () => {
    const response = await request(app)
      .post("/products/create")
      .set('Authorization', `Bearer ${token}`)
      .send({ invoice_id: 99999, description: "PVC PIPE", rate: 15, quantity: 3 })
    expect(response.status).toBe(400)
    expect(response.body.error).toBeDefined()
  })
})