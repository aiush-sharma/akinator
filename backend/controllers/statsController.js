import Character from '../schema/Character.js';
import Question from '../schema/Question.js';
import Submission from '../schema/Submission.js';

export async function getStats(req, res) {
  const [characters, questions, pending] = await Promise.all([
    Character.countDocuments(),
    Question.countDocuments(),
    Submission.countDocuments({ status: 'pending' }),
  ]);
  res.json({ characters, questions, pending });
}