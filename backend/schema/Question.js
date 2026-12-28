import { Schema, model } from "mongoose";

const Question = model(
  "Question",
  new Schema(
    {
      text: { type: String, required: true, trim: true },
      active: { type: Boolean, default: true },
    },
    { timestamps: true },
  ),
);

export default Question;
