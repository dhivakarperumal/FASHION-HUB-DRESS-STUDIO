import mysql from "mysql2/promise";

export let db;

export async function connectDatabase() {
  db = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });
  await db.query("SELECT 1");
  console.log("MySQL connected");
}
