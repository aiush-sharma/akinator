import { Schema, model } from "mongoose";

const GameSession = model(
  "GameSession",
  new Schema(
    {
      history: [
        {
          _id: false,
          questionId: { type: Schema.Types.ObjectId, ref: "Question", required: true },
          value: { type: Number, min: 0, max: 1, required: true },
        },
      ],
      askedQuestionIds: [{ type: Schema.Types.ObjectId, ref: "Question" }],
      rejectedCharacterIds: [{ type: Schema.Types.ObjectId, ref: "Character" }],
      currentQuestionId: { type: Schema.Types.ObjectId, ref: "Question" },
      currentGuessId: { type: Schema.Types.ObjectId, ref: "Character" },
      status: {
        type: String,
        enum: ["playing", "guess", "finished"],
        default: "playing",
      },
    },
    { timestamps: true },
  ),
);

export default GameSession;
