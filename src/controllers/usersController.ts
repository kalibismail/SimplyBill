import pool, { JWT_SECRET } from "../db";
import bcrypt from "bcryptjs";
import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { AuthenticatedRequest } from "../middleware/auth";
import nodemailer from "nodemailer";
import crypto from "crypto"; // For generating secure tokens

// Utility function to check password strength
const checkPasswordStrength = (
  password: string
): { isValid: boolean; error?: string } => {
  const minLength = 8;
  const hasUpperCase = /[A-Z]/.test(password);
  const hasLowerCase = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);

  if (password.length < minLength) {
    return {
      isValid: false,
      error: "Password must be at least 8 characters long",
    };
  }
  if (!hasUpperCase) {
    return {
      isValid: false,
      error: "Password must contain at least one uppercase letter",
    };
  }
  if (!hasLowerCase) {
    return {
      isValid: false,
      error: "Password must contain at least one lowercase letter",
    };
  }
  if (!hasNumber) {
    return {
      isValid: false,
      error: "Password must contain at least one number",
    };
  }
  if (!hasSpecialChar) {
    return {
      isValid: false,
      error: "Password must contain at least one special character",
    };
  }
  return { isValid: true };
};

// Placeholder for sending email (implement with Nodemailer, SendGrid, etc.)
const sendResetPasswordEmail = async (
  email: string,
  token: string
): Promise<void> => {
  // In a real app, you'd use a service like Nodemailer or SendGrid to send the email
  console.log(`Password reset email sent to ${email} with token: ${token}`);
  console.log(
    `Reset link: http://localhost:5173/reset-password?token=${token}`
  );
  // Example with Nodemailer (uncomment and configure):

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: "seng2021error404notfound@gmail.com", // Replace with your Gmail address
      pass: "peexvdqeqjxdouky", // Replace with your Gmail app password
    },
  });
  await transporter.sendMail({
    from: "seng2021error404notfound@gmail.com",
    to: email,
    subject: "Password Reset Request",
    text: `Click the following link to reset your password: http://localhost:5173/reset-password?token=${token}`,
  });
};

export const registerUsers = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res
        .status(400)
        .json({ error: "Bad request, missing email or password field" });
      return;
    }

    // Check password strength
    const passwordCheck = checkPasswordStrength(password);
    if (!passwordCheck.isValid) {
      res.status(400).json({ error: passwordCheck.error });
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
    res.status(201).json({ token });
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

export const deleteUser = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      res.status(400).json({ error: "Invalid user ID" });
      return;
    }

    // Check if the user exists
    const userQuery = await pool.query("SELECT * FROM USERS WHERE id = $1", [
      userId,
    ]);

    if (userQuery.rows.length === 0) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    // Delete user
    await pool.query("DELETE FROM USERS WHERE id = $1", [userId]);

    res.status(200).json({ message: "User deleted successfully" });
  } catch (e) {
    console.error(e);
    res
      .status(500)
      .json({ error: "An error occurred while deleting the user" });
  }
};

export const forgotPassword = async (req: Request, res: Response) => {
  try {
    const { email } = req.body;
    if (!email) {
      res.status(400).json({ error: "Bad request, missing email field" });
      return;
    }

    // Check if user exists
    const userQuery = await pool.query("SELECT * FROM USERS WHERE email = $1", [
      email,
    ]);
    if (userQuery.rows.length === 0) {
      // Don't reveal if the email exists for security reasons
      res
        .status(200)
        .json({ message: "If the email exists, a reset link has been sent" });
      return;
    }

    const user = userQuery.rows[0];

    // Generate a secure reset token
    const resetToken = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour expiry

    // Store the token in the database
    await pool.query(
      "INSERT INTO password_reset_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)",
      [user.id, resetToken, expiresAt]
    );

    // Send the reset token to the user's email
    await sendResetPasswordEmail(email, resetToken);

    res
      .status(200)
      .json({ message: "If the email exists, a reset link has been sent" });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Server error" });
  }
};

export const resetPassword = async (req: Request, res: Response) => {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword) {
      res
        .status(400)
        .json({ error: "Bad request, missing token or new password field" });
      return;
    }

    // Check password strength
    const passwordCheck = checkPasswordStrength(newPassword);
    if (!passwordCheck.isValid) {
      res.status(400).json({ error: passwordCheck.error });
      return;
    }

    // Find the reset token in the database
    const tokenQuery = await pool.query(
      "SELECT * FROM password_reset_tokens WHERE token = $1",
      [token]
    );
    if (tokenQuery.rows.length === 0) {
      res.status(400).json({ error: "Invalid or expired token" });
      return;
    }

    const resetToken = tokenQuery.rows[0];
    const now = new Date();

    // Check if the token has expired
    if (now > new Date(resetToken.expires_at)) {
      res.status(400).json({ error: "Invalid or expired token" });
      return;
    }

    // Get the user associated with the token
    const userQuery = await pool.query("SELECT * FROM USERS WHERE id = $1", [
      resetToken.user_id,
    ]);
    if (userQuery.rows.length === 0) {
      res.status(400).json({ error: "Invalid or expired token" });
      return;
    }

    const user = userQuery.rows[0];

    // Hash the new password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // Update the user's password
    await pool.query("UPDATE USERS SET password = $1 WHERE id = $2", [
      hashedPassword,
      user.id,
    ]);

    // Delete the used token
    await pool.query("DELETE FROM password_reset_tokens WHERE token = $1", [
      token,
    ]);

    res.status(200).json({ message: "Password reset successfully" });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Server error" });
  }
};
