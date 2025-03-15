import pool, { JWT_SECRET } from "../db";
import bcrypt from "bcryptjs";
import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";

export const registerUsers = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res
        .status(400)
        .json({ error: "Bad request, missing email or password field" });
      return;
    }
    const existingUser = await pool.query(
      "SELECT * FROM USERS WHERE email = $1",
      [email]
    );
    if (existingUser.rows.length > 0) {
      res.status(409).json({ error: "User already exists" });
      return;
    }
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = await pool.query(
      "INSERT INTO USERS (email, password) VALUES ($1, $2) RETURNING id",
      [email, hashedPassword]
    );

    const token = jwt.sign({ userId: newUser.rows[0].id }, JWT_SECRET);
    res.status(201).json({ user: newUser.rows[0], token });
    return;
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Server error" });
    return;
  }
};

export const loginUsers = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res
        .status(400)
        .json({ error: "Bad request, missing email or password field" });
      return;
    }
    const userQuery = await pool.query("SELECT * FROM USERS WHERE email = $1", [
      email,
    ]);
    console.log("hello")
    if (userQuery.rows.length === 0) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }
    const user = userQuery.rows[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }
    const token = jwt.sign({ userId: user.id }, JWT_SECRET);
    res.status(200).json({ message: "Login successful", token });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Server error" });
    return;
  }
};

export interface AuthenticatedRequest extends Request {
  user?: { userId: number };
}

export const validateToken = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.header("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "Unauthorized: No token provided" });
    return;
  }
  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: number };
    const user = await pool.query("SELECT * FROM USERS WHERE id = $1", [
      decoded.userId,
    ]);
    if (user.rows.length === 0) {
      res.status(403).json({ error: "Invalid or expired token" });
      return;
    }
    req.user = decoded;
    next();
  } catch (e) {
    res.status(403).json({ error: "Invalid or expired token" });
  }
};


export const deleteUser = async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { email } = req.body;
  
      if (!email) {
        res.status(400).json({ error: "Missing email field"});
        return;
      }
  
      // Check if the seller exists
      const userQuery = await pool.query(
        "SELECT * FROM USERS WHERE email = $1", [email]);
  
      if (userQuery.rows.length === 0) {
        res.status(404).json({ error: "User not found" });
        return;
      }
  
      // Delete seller
      await pool.query("DELETE FROM USERS WHERE email = $1", [email]);
  
      res.status(200).json({ message: "User deleted successfully" });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "An error occured while deleting the user" });
    }
}