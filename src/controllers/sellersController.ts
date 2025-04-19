import { Response } from "express";
import pool from "../db";
import { isValidABN } from "../helpers";
import { AuthenticatedRequest } from "../middleware/auth";

export const getSeller = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { abn, name } = req.query;
    const userId = req.user?.userId;

    if (!abn && !name) {
      res.status(400).json({ error: "ABN or name is required" });
      return;
    }

    let sellerQuery: string = "";
    let sellerParams: any[] = [];

    if (abn) {
      if (!isValidABN(String(abn))) {
        res.status(400).json({ error: "Invalid ABN" });
        return;
      }
      sellerQuery = `
        SELECT name AS name, address, CAST(abn AS TEXT) AS abn
        FROM SELLERS WHERE abn = $1 AND user_id = $2`;
      sellerParams = [abn, userId];
    } else if (name) {
      sellerQuery = `
        SELECT name AS name, address, CAST(abn AS TEXT) AS abn
        FROM SELLERS WHERE name ILIKE $1 AND user_id = $2`;
      sellerParams = [name, userId];
    }

    const result = await pool.query(sellerQuery, sellerParams);

    if (result.rows.length === 0) {
      res.status(404).json({ error: "Seller not found" });
      return;
    }

    const seller = result.rows[0];

    res.status(200).json(seller);
  } catch (e) {
    console.error(e);
    res
      .status(500)
      .json({ error: "An error occurred while getting the seller" });
  }
};

export const createSeller = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  try {
    const { name, address, abn } = req.body;
    const userId = req.user?.userId;
    if (!name || !address || !abn) {
      res.status(400).json({ error: "Missing name or address or abn field" });
      return;
    } else if (!isValidABN(String(abn))) {
      res.status(400).json({ error: "Invalid ABN" });
      return;
    }
    const sellerQuery = await pool.query(
      "SELECT * FROM SELLERS WHERE name = $1 AND address = $2 AND user_id = $3 AND abn = $4",
      [name, address, userId, abn]
    );
    if (sellerQuery.rows.length > 0) {
      res
        .status(409)
        .json({ error: "Seller with those credentials already exists" });
      return;
    }
    const seller = await pool.query(
      "INSERT INTO SELLERS (user_id, abn, name, address) VALUES ($1, $2, $3, $4) RETURNING id, abn, name, address",
      [userId, abn, name, address]
    );
    const { id } = seller.rows[0];

    res.status(201).json({ id: id, name, address, abn: Number(abn) });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Server error" });
  }
};
export const editSeller = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { name, address, abn } = req.body;
    const userId = req.user?.userId;
    if (!name || !address || !abn || !id) {
      res
        .status(400)
        .json({ error: "Missing name, address, id, or abn field" });
      return;
    } else if (!isValidABN(String(abn))) {
      res.status(400).json({ error: "Invalid ABN" });
      return;
    }

    // Check if the seller exists
    const sellerQuery = await pool.query(
      "SELECT * FROM SELLERS WHERE id = $1 AND user_id = $2",
      [id, userId]
    );

    if (sellerQuery.rows.length === 0) {
      res.status(404).json({ error: "Seller not found" });
      return;
    }

    // Update the seller's details
    const updatedSeller = await pool.query(
      "UPDATE SELLERS SET name = $1, address = $2, abn = $3 WHERE id = $4 AND user_id = $5 RETURNING abn, name, address",
      [name, address, abn, id, userId]
    );

    res.status(200).json(updatedSeller.rows[0]);
  } catch (e) {
    console.error(e);
    res
      .status(500)
      .json({ error: "An error occurred while editing the seller" });
  }
};

export const deleteSellerById = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  try {
    const { seller_id } = req.query;
    const userId = req.user?.userId;

    if (!seller_id) {
      res.status(400).json({ error: "Seller ID is required" });
      return;
    }

    // Check if the seller exists
    const sellerQuery = await pool.query(
      "SELECT * FROM SELLERS WHERE id = $1 AND user_id = $2",
      [seller_id, userId]
    );

    if (sellerQuery.rows.length === 0) {
      res.status(404).json({ error: "Seller not found" });
      return;
    }

    // Check if seller is linked to any invoices
    const invoiceQuery = await pool.query(
      "SELECT * FROM INVOICES WHERE seller_id = $1",
      [seller_id]
    );

    if (invoiceQuery.rows.length > 0) {
      res
        .status(409)
        .json({ error: "Cannot delete seller linked to invoices" });
      return;
    }

    // Delete the seller
    await pool.query("DELETE FROM SELLERS WHERE id = $1 AND user_id = $2", [
      seller_id,
      userId,
    ]);

    res.status(200).json({ message: "Seller deleted successfully" });
  } catch (e) {
    console.error(e);
    res
      .status(500)
      .json({ error: "An error occurred while deleting the seller" });
  }
};

export const deleteSellerByAbn = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  try {
    const { abn } = req.query;
    const userId = req.user?.userId;

    if (!abn) {
      res.status(400).json({ error: "Seller ABN is required" });
      return;
    }

    // Check if the seller exists
    const sellerQuery = await pool.query(
      "SELECT * FROM SELLERS WHERE abn = $1 AND user_id = $2",
      [abn, userId]
    );

    if (sellerQuery.rows.length === 0) {
      res.status(404).json({ error: "Seller not found" });
      return;
    }

    // Check if seller is linked to any invoices
    const sellerId = sellerQuery.rows[0].id;
    const invoiceQuery = await pool.query(
      "SELECT * FROM INVOICES WHERE seller_id = $1",
      [sellerId]
    );

    if (invoiceQuery.rows.length > 0) {
      res
        .status(409)
        .json({ error: "Cannot delete seller linked to invoices" });
      return;
    }

    // Delete the seller
    await pool.query("DELETE FROM SELLERS WHERE abn = $1 AND user_id = $2", [
      abn,
      userId,
    ]);

    res.status(200).json({ message: "Seller deleted successfully" });
  } catch (e) {
    console.error(e);
    res
      .status(500)
      .json({ error: "An error occurred while deleting the seller" });
  }
};

export const uploadSellerLogo = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const { seller_id } = req.body;
    const user_id = req.user?.userId;
    const file = req.file;

    if (!seller_id) {
      res.status(400).json({ error: "Missing seller_id" });
      return;
    }

    if (!file) {
      res.status(400).json({ error: "No file uploaded" });
      return;
    }

    if (file.mimetype !== "image/png" && file.mimetype !== "image/jpeg") {
      res.status(400).json({ error: "Only PNG and JPEG formats are allowed" });
      return;
    }

    const sellerQuery = await pool.query(
      "SELECT * FROM SELLERS WHERE id = $1 AND user_id = $2",
      [seller_id, user_id]
    );

    if (sellerQuery.rows.length === 0) {
      res.status(404).json({ error: "Seller not found or unauthorized" });
      return;
    }

    await pool.query(
      `INSERT INTO LOGOS (seller_id, image, mime_type)
       VALUES ($1, $2, $3)
       ON CONFLICT (seller_id) DO UPDATE
       SET image = EXCLUDED.image, mime_type = EXCLUDED.mime_type`,
      [seller_id, file.buffer, file.mimetype]
    );

    res.status(200).json({ message: "Logo uploaded successfully" });
  } catch (error) {
    console.error("Error uploading logo:", error);
    res.status(500).json({ error: "Failed to upload logo" });
  }
};

export const getSellerLogo = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const { seller_id } = req.query;
    const user_id = req.user?.userId;

    if (!seller_id) {
      res.status(400).json({ error: "Missing seller_id" });
      return;
    }

    const sellerQuery = await pool.query(
      "SELECT * FROM SELLERS WHERE id = $1 AND user_id = $2",
      [seller_id, user_id]
    );

    if (sellerQuery.rows.length === 0) {
      res.status(404).json({ error: "Seller not found or unauthorized" });
      return;
    }

    const logoQuery = await pool.query(
      "SELECT image, mime_type FROM LOGOS WHERE seller_id = $1",
      [seller_id]
    );

    if (logoQuery.rows.length === 0) {
      res.status(404).json({ error: "Logo not found" });
      return;
    }

    const logo = logoQuery.rows[0];
    res.setHeader("Content-Type", logo.mime_type);
    res.status(200).send(logo.image);
  } catch (error) {
    console.error("Error fetching logo:", error);
    res.status(500).json({ error: "Failed to fetch logo" });
  }
};

export const getAllSellers = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  try {
    const userId = req.user?.userId;

    // Check if userId is valid
    if (!userId) {
      res.status(400).json({ error: "Invalid user ID" });
      return;
    }

    // Query to get all sellers for the authenticated user
    const sellerQuery = `
      SELECT id, name, address, CAST(abn AS TEXT) AS abn
      FROM SELLERS
      WHERE user_id = $1
      ORDER BY name ASC
    `;
    const result = await pool.query(sellerQuery, [userId]);

    // Check if no sellers are found
    if (result.rows.length === 0) {
      res.status(404).json({ error: "No sellers found" });
      return;
    }

    // Return the list of sellers
    res.status(200).json(result.rows);
  } catch (e) {
    console.error("Error fetching all sellers:", e);
    res
      .status(500)
      .json({ error: "An error occurred while retrieving sellers" });
  }
};
