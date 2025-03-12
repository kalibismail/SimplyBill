import request from "supertest";
import app from "../app";
import pool from "../db";
describe("POST /customers/create ", () => {
  it("should return a 200 status and a customers object", (done) => {
    const response = request(app).post("/customers/create").send({ test: "test" }).end(done);
    // console.log(response);
    // expect(response).toBe(200);
  });
});
describe("PATCH /customers/edit/:customer_id", () => {
  let customerId: number;

  beforeAll(async () => {
    // Insert a test customer into the database
    const res = await pool.query(
      `INSERT INTO CUSTOMERS (user_id, name, address, abn) 
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [1, "Test Customer", "Test Address", 123456789]
    );
    customerId = res.rows[0].id;
  });

  afterAll(async () => {
    // Clean up: Remove test data
    await pool.query("DELETE FROM CUSTOMERS WHERE id = $1", [customerId]);
    await pool.end();
  });

  it("should update the customer details successfully", async () => {
    const res = await request(app)
      .patch(`/customers/edit/${customerId}`)
      .send({
        name: "Updated Name",
        address: "Updated Address",
        abn: 987654321,
      })
      .expect(200);

    expect(res.body).toMatchObject({
      customer_id: customerId,
      name: "Updated Name",
      address: "Updated Address",
      abn: 987654321,
    });
  });

  it("should return 404 if customer does not exist", async () => {
    const res = await request(app)
      .patch(`/customers/edit/99999`) // Non-existent customer ID
      .send({
        name: "Nonexistent",
      })
      .expect(404);

    expect(res.body).toHaveProperty("error", "Customer not found");
  });

  it("should return 400 if ABN is invalid", async () => {
    const res = await request(app)
      .patch(`/customers/edit/${customerId}`)
      .send({
        abn: "invalid_abn",
      })
      .expect(400);

    expect(res.body).toHaveProperty("error", "Invalid ABN");
  });

  it("should return 500 on server error", async () => {
    jest.spyOn(pool, "query").mockImplementationOnce(() => {
      throw new Error("Database error");
    });

    const res = await request(app)
      .patch(`/customers/edit/${customerId}`)
      .send({
        name: "Server Error Test",
      })
      .expect(500);

    expect(res.body).toHaveProperty("error", "An error occurred while editing the customer");
  });
});

jest.mock("../db"); // Mock the database

describe("PATCH /sellers/edit/:abn", () => {
  const mockUser = { userId: 1 };
  const validABN = "12345678901";

  const sellerData = {
    name: "New Seller Name",
    address: "Updated Address",
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should return 400 if required fields are missing", async () => {
    const res = await request(app)
      .patch(`/sellers/edit/${validABN}`)
      .set("Authorization", "Bearer valid_token")
      .send({ name: "New Name" }); // Missing address

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("Missing name, address, or abn field");
  });

  it("should return 400 if ABN is invalid", async () => {
    const res = await request(app)
      .patch(`/sellers/edit/invalidABN`)
      .set("Authorization", "Bearer valid_token")
      .send(sellerData);

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("Invalid ABN");
  });

  it("should return 404 if seller does not exist", async () => {
    (pool.query as jest.Mock).mockResolvedValueOnce({ rows: [] }); // No seller found

    const res = await request(app)
      .patch(`/sellers/edit/${validABN}`)
      .set("Authorization", "Bearer valid_token")
      .send(sellerData);

    expect(res.status).toBe(404);
    expect(res.body.error).toBe("Seller not found");
  });

  it("should update seller and return 200 with updated data", async () => {
    (pool.query as jest.Mock)
      .mockResolvedValueOnce({ rows: [{ abn: validABN, ...sellerData }] }) // Seller exists
      .mockResolvedValueOnce({ rows: [{ abn: validABN, ...sellerData }] }); // Updated seller data

    const res = await request(app)
      .patch(`/sellers/edit/${validABN}`)
      .set("Authorization", "Bearer valid_token")
      .send(sellerData);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("sellerJsonString");
    expect(JSON.parse(res.body.sellerJsonString)).toEqual({ abn: validABN, ...sellerData });
  });

  it("should return 500 if a database error occurs", async () => {
    (pool.query as jest.Mock).mockRejectedValueOnce(new Error("DB error"));

    const res = await request(app)
      .patch(`/sellers/edit/${validABN}`)
      .set("Authorization", "Bearer valid_token")
      .send(sellerData);

    expect(res.status).toBe(500);
    expect(res.body.error).toBe("An error occurred while editing the seller");
  });
});
jest.mock("../db", () => ({
  query: jest.fn(),
}));
const MockPoolQuery = pool.query as jest.Mock; // This fixes the TypeScript error!

describe("PATCH /edit/:invoice_id", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should update an invoice successfully", async () => {
    MockPoolQuery
      .mockImplementationOnce(() => Promise.resolve({ rows: [{ invoice_id: 1 }] })) // Invoice exists
      .mockImplementationOnce(() => Promise.resolve({})); // Update successful

    const response = await request(app)
      .patch("/edit/1")
      .set("Authorization", "Bearer mockToken")
      .send({
        seller: { seller_id: 101, name: "Seller", abn: "123456", address: "Address" },
        customer: { customer_id: 202, name: "Customer", abn: "654321", address: "Address" },
      });

    expect(response.status).toBe(200);
    expect(response.body.invoice_id).toBe(1);
  });
});
jest.mock("../db", () => ({
  query: jest.fn(),
}));

const mockPoolQuery = pool.query as jest.Mock;

describe("PATCH /products/:invoice_id/:product_id", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should update a product successfully", async () => {
    mockPoolQuery
      .mockResolvedValueOnce({ rows: [{ id: 1 }] }) // Product exists
      .mockResolvedValueOnce({}); // Update successful

    const response = await request(app)
      .patch("/products/1/1")
      .send({
        description: "New Product",
        rate: 100,
        quantity: 2,
      });

    expect(response.status).toBe(200);
    expect(response.body.productJsonString).toBe(
      JSON.stringify({
        invoice_id: "1",
        product_id: "1",
        description: "New Product",
        rate: 100,
        quantity: 2,
      })
    );
  });

  it("should return 400 if required fields are missing", async () => {
    const response = await request(app)
      .patch("/products/1/1")
      .send({ rate: 100, quantity: 2 }); // Missing description

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Invalid fields");
  });

  it("should return 404 if the product does not exist", async () => {
    mockPoolQuery.mockResolvedValueOnce({ rows: [] }); // No product found

    const response = await request(app)
      .patch("/products/1/999") // Non-existent product ID
      .send({
        description: "New Product",
        rate: 100,
        quantity: 2,
      });

    expect(response.status).toBe(404);
    expect(response.body.error).toBe("Product not found");
  });

  it("should return 500 if there is a server error", async () => {
    mockPoolQuery.mockRejectedValue(new Error("Database error"));

    const response = await request(app)
      .patch("/products/1/1")
      .send({
        description: "New Product",
        rate: 100,
        quantity: 2,
      });

    expect(response.status).toBe(500);
    expect(response.body.error).toBe("An error occurred while editing the product");
  });
});
