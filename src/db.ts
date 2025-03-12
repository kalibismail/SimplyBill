<<<<<<< HEAD
import { Pool } from "pg";
import dotenv from "dotenv";

dotenv.config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL, // Add this to your .env file
});
=======
// db.js (or db.ts)
import { configDotenv } from "dotenv";
import { Pool } from "pg";
// Centralized pool configuration

configDotenv();

export const JWT_SECRET = process.env.JWT_SECRET as string;
const pool = new Pool({
  host: process.env.DB_HOST,
  port: 5432,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  ssl: { rejectUnauthorized: false },
});

// Export the pool instance
>>>>>>> 61ec78b6e7dea9e69d8c2017a55e588a111867ee
export default pool;
