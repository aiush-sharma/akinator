import bcrypt from "bcryptjs";
import Admin from "../schema/Admin.js";
import { signAdminToken } from "../lib/token.js";
export async function login(req, res) {
  const email = String(req.body?.email ?? "")
    .toLowerCase()
    .trim();
  const password = String(req.body?.password ?? "");

  const admin = await Admin.findOne({ email });
  console.log("db:", Admin.db.name);
  console.log("email received:", email);
  console.log("admin found:", !!admin);
  console.log("hash saved:", !!admin?.passwordHash);
  console.log("password length:", password.length);

  if (
    !admin?.passwordHash ||
    !(await bcrypt.compare(password, admin.passwordHash))
  ) {
    return res.status(401).json({ error: "Wrong email or password" });
  }
  res.json({ token: signAdminToken(admin.id) });
}
