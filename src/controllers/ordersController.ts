import pool from "../db";
import axios from "axios";
import { Request, Response } from "express";
import { AuthenticatedRequest } from "../middleware/auth";

// Base URL for the external Order Management API
const ORDER_API_BASE_URL =
  "https://ravengersordercreate-232663503974.australia-southeast1.run.app";

// In-memory store for cookies (keyed by userId for simplicity)
// In production, consider using a database or session store
const cookieStore: { [key: string]: string } = {};

// Function to log in to the external API and store the cookie
export const loginToOrderAPI = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  try {
    const userId = req.user?.userId;
    const { email, password } = req.body;

    if (!userId) {
      res.status(400).json({ error: "Invalid user ID" });
      return;
    }

    if (!email || !password) {
      res.status(400).json({ error: "Email and password are required" });
      return;
    }

    // Make a login request to the external API
    const response = await axios.post(
      `${ORDER_API_BASE_URL}/api/v2/auth/login`,
      { email, password },
      {
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    // Extract cookies from the Set-Cookie header
    const setCookieHeader = response.headers["set-cookie"];
    if (!setCookieHeader) {
      res
        .status(500)
        .json({ error: "No cookies received from the Order Management API" });
      return;
    }

    // Join the cookies into a single string (e.g., "name=value; name2=value2")
    const cookieString = Array.isArray(setCookieHeader)
      ? setCookieHeader.join("; ")
      : setCookieHeader;

    // Store the cookies in memory, keyed by userId
    cookieStore[userId] = cookieString;

    res
      .status(200)
      .json({ message: "Logged in to Order Management API successfully" });
  } catch (error: any) {
    console.error("Login error:", error);
    res.status(401).json({
      error:
        error.response?.data?.message ||
        "Failed to log in to Order Management API",
    });
  }
};

// Function to fetch order details from the external API using the stored cookie
export const fetchOrderDetails = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  try {
    const userId = req.user?.userId;
    const { orderId } = req.params;

    if (!userId) {
      res.status(400).json({ error: "Invalid user ID" });
      return;
    }

    if (!orderId || isNaN(parseInt(orderId))) {
      res.status(400).json({ error: "Invalid order ID" });
      return;
    }

    // Retrieve the stored cookies for this user
    const cookies = cookieStore[userId];
    if (!cookies) {
      res.status(401).json({
        error: "Not logged in to Order Management API. Please log in first.",
      });
      return;
    }

    // Fetch order details using the stored cookies
    const response = await axios.get(
      `${ORDER_API_BASE_URL}/api/v2/order/${orderId}/details`,
      {
        headers: {
          Cookie: cookies,
        },
      }
    );

    res.status(200).json({
      message: "Order details fetched successfully",
      orderDetails: response.data,
    });
  } catch (error: any) {
    console.error("Fetch order details error:", error);
    res.status(error.response?.status || 500).json({
      error: error.response?.data?.message || "Failed to fetch order details",
    });
  }
};

// Function to create a seller in your system if they don’t exist
const ensureSellerExists = async (userId: number, sellerParty: any) => {
  const { partyName, postalAddress, abn } = sellerParty;
  const address = `${postalAddress.street}, ${postalAddress.city}, ${postalAddress.country}`;

  // Check if seller exists by name and address
  const existingSeller = await pool.query(
    "SELECT * FROM sellers WHERE name = $1 AND address = $2 AND user_id = $3",
    [partyName, address, userId]
  );

  if (existingSeller.rows.length > 0) {
    return existingSeller.rows[0].id;
  }

  // Validate or set a default ABN for sellers (since it's required)
  const sellerAbn = abn && /^[0-9]{11}$/.test(abn) ? abn : "12345678901"; // Placeholder ABN if not provided

  // Create a new seller
  const newSeller = await pool.query(
    "INSERT INTO sellers (user_id, abn, name, address) VALUES ($1, $2, $3, $4) RETURNING id",
    [userId, sellerAbn, partyName, address]
  );

  return newSeller.rows[0].id;
};

// Function to create a customer in your system if they don’t exist
const ensureCustomerExists = async (userId: number, buyerParty: any) => {
  const { partyName, postalAddress, abn } = buyerParty;
  const address = `${postalAddress.street}, ${postalAddress.city}, ${postalAddress.country}`;

  // Check if customer exists by name and address
  const existingCustomer = await pool.query(
    "SELECT * FROM customers WHERE name = $1 AND address = $2 AND user_id = $3",
    [partyName, address, userId]
  );

  if (existingCustomer.rows.length > 0) {
    return existingCustomer.rows[0].id;
  }

  // Validate ABN for customers (optional field)
  const customerAbn = abn && /^[0-9]{11}$/.test(abn) ? abn : null;

  // Create a new customer
  const newCustomer = await pool.query(
    "INSERT INTO customers (user_id, name, address, abn) VALUES ($1, $2, $3, $4) RETURNING id",
    [userId, partyName, address, customerAbn]
  );

  return newCustomer.rows[0].id;
};

// Endpoint to create an invoice from order details provided by the frontend
export const createInvoiceFromOrder = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  try {
    const userId = req.user?.userId;
    const orderDetails = req.body;

    if (!userId) {
      res.status(400).json({ error: "Invalid user ID" });
      return;
    }

    if (
      !orderDetails ||
      !orderDetails.lineItems ||
      !orderDetails.sellerParty ||
      !orderDetails.buyerParty
    ) {
      res.status(400).json({ error: "Invalid order details" });
      return;
    }

    // Validate required fields in sellerParty and buyerParty
    if (
      !orderDetails.sellerParty.partyName ||
      !orderDetails.sellerParty.postalAddress ||
      !orderDetails.buyerParty.partyName ||
      !orderDetails.buyerParty.postalAddress
    ) {
      res.status(400).json({
        error: "Missing required fields in sellerParty or buyerParty",
      });
      return;
    }

    // Create or get the seller
    const sellerId = await ensureSellerExists(userId, orderDetails.sellerParty);

    // Create or get the customer
    const customerId = await ensureCustomerExists(
      userId,
      orderDetails.buyerParty
    );

    // Create the invoice in your system (only seller_id and customer_id are required)
    const newInvoice = await pool.query(
      "INSERT INTO invoices (seller_id, customer_id) VALUES ($1, $2) RETURNING id",
      [sellerId, customerId]
    );
    const invoiceId = newInvoice.rows[0].id;

    // Create the products in your system
    const products = orderDetails.lineItems.map((item: any, index: number) => ({
      id: index + 1, // Assign a unique id for each product (positive integer)
      invoice_id: invoiceId,
      description: item.itemDescription,
      quantity: Math.floor(item.quantity), // Convert to integer
      rate: Math.floor(item.unitPrice), // Convert to integer
    }));

    for (const product of products) {
      // Validate product fields
      if (!product.description || product.quantity <= 0 || product.rate <= 0) {
        throw new Error(
          "Invalid product data: description, quantity, and rate must be valid"
        );
      }

      await pool.query(
        "INSERT INTO products (id, invoice_id, description, quantity, rate) VALUES ($1, $2, $3, $4, $5)",
        [
          product.id,
          product.invoice_id,
          product.description,
          product.quantity,
          product.rate,
        ]
      );
    }

    // Clear the cookies for this user after creating the invoice
    delete cookieStore[userId];

    res.status(201).json({
      message: "Invoice created successfully from order",
      invoice: { id: invoiceId, seller_id: sellerId, customer_id: customerId },
      products,
    });
  } catch (error: any) {
    console.error(error);
    res
      .status(500)
      .json({ error: error.message || "Failed to create invoice from order" });
  }
};
