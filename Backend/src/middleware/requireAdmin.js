import jwt from "jsonwebtoken";

/**
 * Verify JWT bearer token and ensure the authenticated user has admin privileges.
 */
export function requireAdmin(request, response, next) {
  const token = request.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token || !process.env.JWT_SECRET) {
    return response.status(401).json({ message: "Please log in to access the admin dashboard." });
  }
  try {
    const user = jwt.verify(token, process.env.JWT_SECRET);
    if (!["admin", "superadmin"].includes(user.role)) {
      return response.status(403).json({ message: "Administrator access is required." });
    }
    request.user = user;
    return next();
  } catch {
    return response.status(401).json({ message: "Your session has expired. Please log in again." });
  }
}
