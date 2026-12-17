import { randomUUID } from "node:crypto";
import { unlink } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import {
  createUser,
  deactivateUserAccount,
  findUserByIdentifier,
  findUserByUserId,
  formatSafeUser,
  updateUserNotificationPreferences,
  updateUserPasswordHash,
  updateUserProfile,
  updateUserProfileImage,
  deleteUserByNumericId,
  findUserByNumericId,
  listUsers,
  updateAdminUser,
} from "../modules/authModule.js";

const profilesUploadDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../uploads/profiles");
let googleOAuthClient;
let googleOAuthAudience = "";

async function removeLocalProfileFile(profileImage) {
  if (!profileImage || !profileImage.startsWith("/uploads/profiles/")) return;
  const fileName = path.basename(profileImage);
  try {
    await unlink(path.join(profilesUploadDir, fileName));
  } catch {
    // Ignore missing file on disk
  }
}

export function requireAuth(request, response, next) {
  const token = request.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token || !process.env.JWT_SECRET) {
    return response.status(401).json({ message: "Please log in to continue." });
  }
  try {
    request.user = jwt.verify(token, process.env.JWT_SECRET);
    return next();
  } catch {
    return response.status(401).json({ message: "Your session has expired. Please log in again." });
  }
}

export async function register(request, response) {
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
    await createUser({
      userId: randomUUID(),
      username: cleanUsername,
      email: cleanEmail,
      phone: cleanPhone,
      passwordHash,
    });
    return response.status(201).json({ message: "Registration successful. Please log in." });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return response.status(409).json({ message: "Email or phone is already registered." });
    }
    console.error("Registration failed:", error);
    return response.status(500).json({ message: "Registration failed. Please try again later." });
  }
}

export async function login(request, response) {
  const rawIdentifier = typeof request.body?.identifier === "string"
    ? request.body.identifier.trim()
    : "";
  const identifier = rawIdentifier.includes("@") ? rawIdentifier.toLowerCase() : rawIdentifier;
  const password = typeof request.body?.password === "string"
    ? request.body.password
    : "";

  if (!identifier || !password) {
    return response.status(400).json({ message: "Email or phone and password are required." });
  }

  try {
    const user = await findUserByIdentifier(identifier);

    if (!user?.password_hash || !(await bcrypt.compare(password, user.password_hash))) {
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
    return response.json({ user: formatSafeUser(user), token });
  } catch (error) {
    console.error("Login failed:", error);
    return response.status(500).json({ message: "Login failed. Please try again later." });
  }
}

export async function googleLogin(request, response) {
  const credential = typeof request.body?.credential === "string"
    ? request.body.credential.trim()
    : "";
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  if (!clientId) {
    console.error("Google login is unavailable because GOOGLE_CLIENT_ID is not configured.");
    return response.status(503).json({ message: "Google sign-in is not configured on the server." });
  }
  if (!credential || credential.length > 8192) {
    return response.status(400).json({ message: "A valid Google credential is required." });
  }

  let googleUser;
  try {
    if (googleOAuthAudience !== clientId) {
      googleOAuthClient = new OAuth2Client(clientId);
      googleOAuthAudience = clientId;
    }
    const ticket = await googleOAuthClient.verifyIdToken({ idToken: credential, audience: clientId });
    googleUser = ticket.getPayload();
  } catch {
    console.warn("Google ID token verification failed.");
    return response.status(401).json({ message: "Google sign-in could not verify your account." });
  }

  const email = typeof googleUser?.email === "string" ? googleUser.email.trim().toLowerCase() : "";
  if (!email || googleUser.email_verified !== true) {
    return response.status(401).json({ message: "Google must provide a verified email address." });
  }

  let user;
  let created = false;
  try {
    user = await findUserByIdentifier(email);
    if (!user) {
      const googleName = String(googleUser.name || "").trim();
      const emailName = email.split("@")[0].replace(/[._-]+/g, " ").trim();
      const name = (googleName || emailName || "Google User").slice(0, 150);
      const usernameCandidate = (googleName || email.split("@")[0] || "Google User").slice(0, 100);
      const username = usernameCandidate.length >= 2 ? usernameCandidate : "Google User";
      try {
        await createUser({
          userId: randomUUID(),
          username,
          name,
          email,
          phone: null,
          passwordHash: null,
        });
        created = true;
      } catch (error) {
        if (error.code !== "ER_DUP_ENTRY") throw error;
      }
      user = await findUserByIdentifier(email);
    }
    if (!user || String(user.email || "").trim().toLowerCase() !== email) {
      throw new Error("Google account could not be created or loaded.");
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
    return response.status(created ? 201 : 200).json({ user: formatSafeUser(user), token, created });
  } catch (error) {
    console.error("Google login failed:", error);
    return response.status(500).json({ message: "Google sign-in failed. Please try again later." });
  }
}

export async function getMe(request, response) {
  try {
    const user = await findUserByUserId(request.user.userId);
    if (!user) {
      return response.status(404).json({ message: "User account not found." });
    }
    return response.json({ user });
  } catch (error) {
    console.error("Could not load profile:", error);
    return response.status(500).json({ message: "Unable to load your profile." });
  }
}

export async function updateMe(request, response) {
  const body = request.body || {};
  const cleanName = typeof body.name === "string" ? body.name.trim() : "";
  const cleanEmail = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const cleanPhone = typeof body.phone === "string" ? body.phone.trim() : "";
  const cleanAddress = typeof body.address === "string" ? body.address.trim().slice(0, 1000) : "";

  if (cleanName.length < 2 || cleanName.length > 150) {
    return response.status(400).json({ message: "Full name must be between 2 and 150 characters." });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanEmail.length > 254) {
    return response.status(400).json({ message: "Please provide a valid email address." });
  }
  if (cleanPhone && (cleanPhone.length < 6 || cleanPhone.length > 32)) {
    return response.status(400).json({ message: "Please provide a valid mobile number." });
  }

  try {
    const existing = await findUserByUserId(request.user.userId);
    if (!existing) {
      return response.status(404).json({ message: "User account not found." });
    }

    const updated = await updateUserProfile(request.user.userId, {
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone || existing.phone,
      address: cleanAddress,
    });
    return response.json({ user: updated, message: "Profile updated." });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return response.status(409).json({ message: "Email or mobile number is already used by another account." });
    }
    console.error("Could not update profile:", error);
    return response.status(500).json({ message: "Unable to save your profile." });
  }
}

export async function changePassword(request, response) {
  const currentPassword = typeof request.body?.currentPassword === "string" ? request.body.currentPassword : "";
  const newPassword = typeof request.body?.newPassword === "string" ? request.body.newPassword : "";

  if (!currentPassword) {
    return response.status(400).json({ message: "Enter your current password." });
  }
  if (newPassword.length < 8 || Buffer.byteLength(newPassword, "utf8") > 72) {
    return response.status(400).json({ message: "New password must be between 8 and 72 characters." });
  }

  try {
    const user = await findUserByUserId(request.user.userId, true);
    if (!user) {
      return response.status(404).json({ message: "User account not found." });
    }
    if (!user.password_hash || !(await bcrypt.compare(currentPassword, user.password_hash))) {
      return response.status(401).json({ message: "Current password is incorrect." });
    }

    const nextHash = await bcrypt.hash(newPassword, 12);
    await updateUserPasswordHash(request.user.userId, nextHash);
    return response.json({ message: "Password updated." });
  } catch (error) {
    console.error("Could not update password:", error);
    return response.status(500).json({ message: "Unable to update your password." });
  }
}

export async function uploadProfilePhoto(request, response) {
  if (!request.file) {
    return response.status(400).json({ message: "Select a profile photo to upload." });
  }

  const nextImagePath = `/uploads/profiles/${request.file.filename}`;
  try {
    const existing = await findUserByUserId(request.user.userId);
    if (!existing) {
      return response.status(404).json({ message: "User account not found." });
    }

    const updated = await updateUserProfileImage(request.user.userId, nextImagePath);
    if (existing.profile_image && existing.profile_image !== nextImagePath) {
      await removeLocalProfileFile(existing.profile_image);
    }
    return response.json({ user: updated, message: "Profile photo updated." });
  } catch (error) {
    console.error("Could not update profile photo:", error);
    return response.status(500).json({ message: "Unable to upload profile photo." });
  }
}

export async function removeProfilePhoto(request, response) {
  try {
    const existing = await findUserByUserId(request.user.userId);
    if (!existing) {
      return response.status(404).json({ message: "User account not found." });
    }

    const updated = await updateUserProfileImage(request.user.userId, null);
    if (existing.profile_image) {
      await removeLocalProfileFile(existing.profile_image);
    }
    return response.json({ user: updated, message: "Profile photo removed." });
  } catch (error) {
    console.error("Could not remove profile photo:", error);
    return response.status(500).json({ message: "Unable to remove profile photo." });
  }
}

export async function updateNotifications(request, response) {
  const body = request.body || {};
  const preferences = {
    email: body.email !== false,
    orders: body.orders !== false,
  };

  try {
    const updated = await updateUserNotificationPreferences(request.user.userId, preferences);
    if (!updated) {
      return response.status(404).json({ message: "User account not found." });
    }
    return response.json({ user: updated, message: "Notification preferences updated." });
  } catch (error) {
    console.error("Could not update notification preferences:", error);
    return response.status(500).json({ message: "Unable to save notification preferences." });
  }
}

export async function deactivateAccount(request, response) {
  const currentPassword = typeof request.body?.currentPassword === "string" ? request.body.currentPassword : "";
  if (!currentPassword) {
    return response.status(400).json({ message: "Enter your current password to confirm deactivation." });
  }

  try {
    const user = await findUserByUserId(request.user.userId, true);
    if (!user) {
      return response.status(404).json({ message: "User account not found." });
    }
    if (!(await bcrypt.compare(currentPassword, user.password_hash))) {
      return response.status(401).json({ message: "Current password is incorrect." });
    }

    await deactivateUserAccount(request.user.userId);
    return response.json({ message: "Account deactivated." });
  } catch (error) {
    console.error("Could not deactivate account:", error);
    return response.status(500).json({ message: "Unable to deactivate your account." });
  }
}

export async function getUsers(request, response) {
  try {
    const users = await listUsers({
      startDate: typeof request.query.startDate === "string" ? request.query.startDate : "",
      endDate: typeof request.query.endDate === "string" ? request.query.endDate : "",
    });
    return response.json({ users });
  } catch (error) {
    console.error("Could not load users:", error);
    return response.status(500).json({ message: "Unable to load users." });
  }
}

export async function createAdminUser(request, response) {
  const body = request.body || {};
  const username = typeof body.username === "string" ? body.username.trim() : "";
  const name = typeof body.name === "string" ? body.name.trim() : username;
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const phone = typeof body.phone === "string" ? body.phone.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const role = ["admin", "superadmin", "user"].includes(String(body.role || "").toLowerCase())
    ? String(body.role).toLowerCase()
    : "user";

  if (username.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8) {
    return response.status(400).json({ message: "Please provide valid user details and a password of at least 8 characters." });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 12);
    await createUser({ userId: randomUUID(), username, name, email, phone, passwordHash, role });
    return response.status(201).json({ message: "User created." });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return response.status(409).json({ message: "Email or phone is already registered." });
    }
    console.error("Could not create user:", error);
    return response.status(500).json({ message: "Unable to create user." });
  }
}

export async function updateAdminUserById(request, response) {
  const id = Number(request.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    return response.status(400).json({ message: "Invalid user id." });
  }

  const body = request.body || {};
  const existing = await findUserByNumericId(id);
  if (!existing) return response.status(404).json({ message: "User not found." });

  const username = typeof body.username === "string" ? body.username.trim() : existing.username;
  const name = typeof body.name === "string" ? body.name.trim() : existing.name;
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : existing.email;
  const phone = typeof body.phone === "string" ? body.phone.trim() : existing.phone;
  const role = ["admin", "superadmin", "user"].includes(String(body.role || existing.role).toLowerCase())
    ? String(body.role || existing.role).toLowerCase()
    : existing.role;
  const status = String(body.status || existing.status).toLowerCase() === "inactive" ? "Inactive" : "Active";

  if (username.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return response.status(400).json({ message: "Please provide valid user details." });
  }

  try {
    const updated = await updateAdminUser(id, { username, name, email, phone, role, status });
    return response.json({ user: updated, message: "User updated." });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return response.status(409).json({ message: "Email or phone is already used by another account." });
    }
    console.error("Could not update user:", error);
    return response.status(500).json({ message: "Unable to update user." });
  }
}

export async function deleteAdminUser(request, response) {
  const id = Number(request.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    return response.status(400).json({ message: "Invalid user id." });
  }
  try {
    if (!(await deleteUserByNumericId(id))) {
      return response.status(404).json({ message: "User not found." });
    }
    return response.json({ message: "User deleted." });
  } catch (error) {
    console.error("Could not delete user:", error);
    return response.status(500).json({ message: "Unable to delete user." });
  }
}
