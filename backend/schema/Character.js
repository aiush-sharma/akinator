import { Schema, model } from "mongoose";

const Character = model(
  "Character",
  new Schema(
    {
      name: { type: String, required: true, unique: true, trim: true },
      imageUrl: String,
      imageSource: String,
      answers: { type: Map, of: { type: Number, min: 0, max: 1 }, default: {} },
      timesPlayed: { type: Number, default: 0 },
    },
    { timestamps: true },
  ),
);

export default Character;
