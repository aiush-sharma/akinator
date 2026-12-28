import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import Admin from "./schema/Admin.js";

import dns from "node:dns";
dns.setServers(["8.8.8.8", "1.1.1.1"]);
const email = process.env.ADMIN_EMAIL.toLowerCase().trim();
const password = process.env.ADMIN_PASSWORD;

await mongoose.connect(process.env.MONGO_URI);
await Admin.findOneAndUpdate(
  { email },
  { passwordHash: await bcrypt.hash(password, 12) },
  { upsert: true },
);
console.log(
  "Saved:",
  email,
  "| password length:",
  password.length,
  "| db:",
  mongoose.connection.name,
);
await mongoose.disconnect();
