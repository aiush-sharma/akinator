import jwt from "jsonwebtoken";

export default function requireAdmin(req, res, next) {
  const [type, token] = (req.headers.authorization || "").split(" ");
  if (type !== "Bearer" || !token)
    return res.status(401).json({ error: "Login required" });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
    if (payload.role !== "admin")
      return res.status(403).json({ error: "Forbidden" });
    req.adminId = payload.sub;
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
  }
}
