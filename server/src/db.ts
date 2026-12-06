import { Pool } from "pg";
import { CONFIG } from "./config";

if (!CONFIG.DATABASE_URL) {
  console.warn("[db] DATABASE_URL is not set.");
}

export const pool = new Pool({
  connectionString: CONFIG.DATABASE_URL,
});

export const query = (text: string, params?: Array<string | number | boolean | null>) =>
  pool.query(text, params);
