import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import Admin from "./schema/Admin.js";

const { MONGO_URI, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12) {
  throw new Error("Set ADMIN_EMAIL and an ADMIN_PASSWORD of 12+ characters");
}
await mongoose.connect(MONGO_URI);
await Admin.create({
  email: ADMIN_EMAIL,
  passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 12),
});
console.log("Admin created");
await mongoose.disconnect();
