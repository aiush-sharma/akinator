import jwt from "jsonwebtoken";

export const signAdminToken = (id) =>
  jwt.sign({ role: "admin" }, process.env.JWT_SECRET, {
    subject: id,
    expiresIn: "2h",
  });
