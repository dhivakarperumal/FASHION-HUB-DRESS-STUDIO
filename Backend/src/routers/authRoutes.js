import { randomUUID } from "node:crypto";
import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { db } from "../config/db.js";

const router = Router();

router.post("/register", async (request, response) => {
  const { username, email, phone, password } = request.body || {};
  const cleanUsername = typeof username === "string" ? username.trim() : "";
  const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  const cleanPhone = typeof phone === "string" ? phone.trim() : "";

  if (
    cleanUsername.length < 2 ||
    cleanUsername.length > 100 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) ||
    cleanEmail.length > 254 ||
    cleanPhone.length < 6 ||
    cleanPhone.length > 32 ||
    typeof password !== "string" ||
    password.length < 8 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    return response.status(400).json({ message: "Please provide valid registration details." });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 12);
    await db.execute(
      `INSERT INTO users (user_id, username, email, phone, password_hash)
       VALUES (?, ?, ?, ?, ?)`,
      [randomUUID(), cleanUsername, cleanEmail, cleanPhone, passwordHash],
    );
    return response.status(201).json({ message: "Registration successful. Please log in." });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return response.status(409).json({ message: "Email or phone is already registered." });
    }
    console.error("Registration failed:", error);
    return response.status(500).json({ message: "Registration failed. Please try again later." });
  }
});

router.post("/login", async (request, response) => {
  const identifier = typeof request.body?.identifier === "string"
    ? request.body.identifier.trim()
    : "";
  const password = typeof request.body?.password === "string"
    ? request.body.password
    : "";

  if (!identifier || !password) {
    return response.status(400).json({ message: "Email or phone and password are required." });
  }

  try {
    const [users] = await db.execute(
      `SELECT id, user_id, username, email, phone, password_hash, role, status
       FROM users
       WHERE email = ? OR phone = ?
       LIMIT 1`,
      [identifier.toLowerCase(), identifier],
    );
    const user = users[0];

    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return response.status(401).json({ message: "Invalid email, phone, or password." });
    }
    if (String(user.status).toLowerCase() !== "active") {
      return response.status(403).json({ message: "This account is inactive." });
    }
    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is not configured");
    }

    const token = jwt.sign(
      { userId: user.user_id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "1d" },
    );
    const { password_hash: _passwordHash, ...safeUser } = user;
    return response.json({ user: safeUser, token });
  } catch (error) {
    console.error("Login failed:", error);
    return response.status(500).json({ message: "Login failed. Please try again later." });
  }
});

export default router;
