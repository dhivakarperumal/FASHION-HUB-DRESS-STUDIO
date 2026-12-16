import jwt from "jsonwebtoken";

export function optionalAuth(request, response, next) {
  const token = request.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return next();
  if (!process.env.JWT_SECRET) {
    return response.status(500).json({ message: "Authentication is not configured." });
  }

  try {
    request.user = jwt.verify(token, process.env.JWT_SECRET);
    return next();
  } catch {
    return response.status(401).json({ message: "Your session has expired. Please log in again." });
  }
}
