import { Schema, model } from "mongoose";

const Submission = model(
  "Submission",
  new Schema(
    {
      name: { type: String, required: true, trim: true },
      question: { type: String, trim: true },
      answer: { type: Number, min: 0, max: 1 },
      history: [
        {
          _id: false,
          questionId: { type: Schema.Types.ObjectId, ref: "Question" },
          value: Number,
        },
      ],
      status: {
        type: String,
        enum: ["pending", "approved", "rejected"],
        default: "pending",
      },
    },
    { timestamps: true },
  ),
);

export default Submission;
