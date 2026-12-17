import assert from "node:assert/strict";
import { test, mock } from "node:test";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

let matchingUser;
const queriedIdentifiers = [];
let createdUser;

mock.module("../modules/authModule.js", {
  namedExports: {
    createUser: async (user) => {
      createdUser = user;
    },
    deactivateUserAccount: async () => {},
    findUserByIdentifier: async (identifier) => {
      queriedIdentifiers.push(identifier);
      return matchingUser;
    },
    findUserByUserId: async () => null,
    formatSafeUser: (user) => ({
      id: user.id,
      user_id: user.user_id,
      email: user.email,
      role: user.role,
    }),
    updateUserNotificationPreferences: async () => {},
    updateUserPasswordHash: async () => {},
    updateUserProfile: async () => {},
    updateUserProfileImage: async () => {},
    deleteUserByNumericId: async () => {},
    findUserByNumericId: async () => null,
    listUsers: async () => [],
    updateAdminUser: async () => {},
  },
});

const { login, register } = await import("./authController.js");
const passwordHash = await bcrypt.hash("correct-password", 4);
const validUser = {
  id: 1,
  user_id: "a0b1c2d3-e4f5-4678-9012-abcdef123456",
  email: "admin@example.com",
  password_hash: passwordHash,
  role: "admin",
  status: "Active",
};

function createResponse() {
  return {
    statusCode: 200,
    body: null,
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

test("registration normalizes email before storing the account", async () => {
  createdUser = null;
  const response = createResponse();

  await register({
    body: {
      username: "Studio User",
      email: "  New.User@Example.COM ",
      phone: "9876543210",
      password: "correct-password",
    },
  }, response);

  assert.equal(response.statusCode, 201);
  assert.equal(createdUser.email, "new.user@example.com");
  assert.ok(await bcrypt.compare("correct-password", createdUser.passwordHash));
});

test("login normalizes email, verifies bcrypt, and returns a JWT on success", async () => {
  process.env.JWT_SECRET = "test-login-secret";
  matchingUser = validUser;
  queriedIdentifiers.length = 0;
  const response = createResponse();

  await login({
    body: { identifier: "  ADMIN@Example.COM  ", password: "correct-password" },
  }, response);

  assert.equal(queriedIdentifiers[0], "admin@example.com");
  assert.equal(response.statusCode, 200);
  assert.equal(response.body.user.email, "admin@example.com");
  assert.equal(response.body.user.password_hash, undefined);
  const tokenPayload = jwt.verify(response.body.token, process.env.JWT_SECRET);
  assert.equal(tokenPayload.userId, validUser.user_id);
  assert.equal(tokenPayload.role, validUser.role);
  assert.ok(tokenPayload.exp > tokenPayload.iat);
});

test("login rejects an incorrect password without issuing a token", async () => {
  matchingUser = validUser;
  const response = createResponse();

  await login({
    body: { identifier: "admin@example.com", password: "wrong-password" },
  }, response);

  assert.equal(response.statusCode, 401);
  assert.deepEqual(response.body, { message: "Invalid email, phone, or password." });
});
