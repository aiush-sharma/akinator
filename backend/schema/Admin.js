import { Schema, model } from "mongoose";

const Admin = model(
  "Admin",
  new Schema({
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true },
  }),
);

export default Admin;
