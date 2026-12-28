import Character from "../schema/Character.js";
import Question from "../schema/Question.js";
import Submission from "../schema/Submission.js";

export async function listSubmissions(req, res) {
  const items = await Submission.find({ status: "pending" })
    .sort("createdAt")
    .limit(100);
  res.json(items);
}

export async function reviewSubmission(req, res) {
  const { action } = req.body ?? {};
  if (!["approve", "reject"].includes(action)) {
    return res.status(400).json({ error: "action must be approve or reject" });
  }

  const sub = await Submission.findOneAndUpdate(
    { _id: req.params.id, status: "pending" },
    { status: action === "approve" ? "approved" : "rejected" },
    { new: true },
  );
  if (!sub)
    return res.status(404).json({ error: "Pending submission not found" });
  if (action === "reject") return res.json(sub);

  try {
    const answers = {};
    for (const h of sub.history) answers[`answers.${h.questionId}`] = h.value;
    if (sub.question) {
      const q = await Question.findOneAndUpdate(
        { text: sub.question },
        { $setOnInsert: { text: sub.question } },
        { upsert: true, new: true },
      );
      answers[`answers.${q.id}`] = sub.answer ?? 0.5;
    }
    const character = await Character.findOneAndUpdate(
      { name: sub.name },
      { $set: answers, $setOnInsert: { name: sub.name } },
      {
        upsert: true,
        new: true,
        runValidators: true,
        collation: { locale: "en", strength: 2 },
      },
    );
    res.json({ submission: sub, character });
  } catch (err) {
    await Submission.updateOne({ _id: sub._id }, { status: "pending" });
    throw err;
  }
}
