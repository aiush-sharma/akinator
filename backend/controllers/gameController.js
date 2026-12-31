import { isValidObjectId } from "mongoose";
import Character from "../schema/Character.js";
import GameSession from "../schema/GameSession.js";
import Question from "../schema/Question.js";
import Submission from "../schema/Submission.js";

const MAX_QUESTIONS = 20;
const MIN_QUESTIONS_BEFORE_GUESS = 15;
const GUESS_CONFIDENCE = 0.85;
const MIN_GUESS_MARGIN = 0.05;

function fail(status, message) {
  const error = new Error(message);
  error.status = status;
  throw error;
}

function questionPayload(question) {
  return { _id: question.id, id: question.id, text: question.text };
}

function questionState(session, question) {
  if (!session.askedQuestionIds.some((id) => String(id) === String(question._id))) {
    session.askedQuestionIds.push(question._id);
  }
  session.currentQuestionId = question._id;
  session.status = "playing";
  session.currentGuessId = undefined;
  return {
    sessionId: session.id,
    question: questionPayload(question),
    questionCount: session.history.length + 1,
    done: false,
    status: "question",
  };
}

function characterAnswer(character, questionId) {
  const answers = character.answers;
  const answer = answers instanceof Map
    ? answers.get(String(questionId))
    : answers?.[String(questionId)];
  return typeof answer === "number" && Number.isFinite(answer) ? answer : 0.5;
}

function rankCharacters(characters, history) {
  return characters
    .map((character) => {
      const score = history.length
        ? history.reduce(
            (total, answer) =>
              total + 1 - Math.abs(characterAnswer(character, answer.questionId) - answer.value),
            0,
          ) / history.length
        : 0;
      return { character, score };
    })
    .sort(
      (left, right) =>
        right.score - left.score ||
        (left.character.timesPlayed ?? 0) - (right.character.timesPlayed ?? 0),
    );
}

function questionInformationGain(question, characters) {
  const counts = [0, 0, 0];
  for (const character of characters) {
    const answer = characterAnswer(character, question._id);
    if (answer >= 0.75) counts[0] += 1;
    else if (answer <= 0.25) counts[1] += 1;
    else counts[2] += 1;
  }

  if (characters.length === 0) return 0;
  return counts.reduce((entropy, count) => {
    if (count === 0) return entropy;
    const probability = count / characters.length;
    return entropy - probability * Math.log2(probability);
  }, 0);
}

async function findNextQuestion(askedQuestionIds, characters) {
  const questions = await Question.find({
    active: true,
    _id: { $nin: askedQuestionIds },
  }).sort({ createdAt: 1, _id: 1 });

  let bestQuestion = null;
  let bestInformationGain = -1;
  for (const question of questions) {
    const informationGain = questionInformationGain(question, characters);
    if (informationGain > bestInformationGain) {
      bestQuestion = question;
      bestInformationGain = informationGain;
    }
  }
  return bestQuestion;
}

async function guessState(session, character) {
  if (!character) fail(409, "No characters are available to guess.");
  session.currentQuestionId = undefined;
  session.currentGuessId = character._id;
  session.status = "guess";
  await session.save();
  return {
    sessionId: session.id,
    guess: {
      _id: character.id,
      id: character.id,
      name: character.name,
      ...(character.imageUrl ? { imageUrl: character.imageUrl } : {}),
      ...(character.imageSource ? { imageSource: character.imageSource } : {}),
    },
    questionCount: session.history.length,
    done: true,
    status: "guess",
  };
}

export async function createGame(req, res) {
  const [activeQuestionCount, characters] = await Promise.all([
    Question.countDocuments({ active: true }),
    Character.find({}),
  ]);
  if (activeQuestionCount < MIN_QUESTIONS_BEFORE_GUESS) {
    fail(
      409,
      `At least ${MIN_QUESTIONS_BEFORE_GUESS} active questions are required to start a game.`,
    );
  }
  if (characters.length === 0) fail(409, "No characters are available to guess.");

  const question = await findNextQuestion([], characters);
  if (!question) fail(409, "No active questions are available.");

  const session = await GameSession.create({
    askedQuestionIds: [question._id],
    currentQuestionId: question._id,
  });
  res.status(201).json({
    sessionId: session.id,
    question: questionPayload(question),
    questionCount: 1,
    done: false,
    status: "question",
  });
}

export async function submitAnswer(req, res) {
  const { questionId, value } = req.body ?? {};
  const session = await GameSession.findById(req.params.id);
  if (!session) fail(404, "Game session not found.");
  if (session.status !== "playing" || !session.currentQuestionId) {
    fail(409, "This game session is not waiting for an answer.");
  }
  if (!isValidObjectId(questionId) || String(questionId) !== String(session.currentQuestionId)) {
    fail(400, "The question does not match the current game question.");
  }
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 1) {
    fail(400, "Answer value must be a number from 0 to 1.");
  }

  const question = await Question.findById(questionId);
  if (!question) fail(404, "The current question is no longer available.");

  session.history.push({ questionId, value });
  const rankedCharacters = rankCharacters(
    await Character.find({ _id: { $nin: session.rejectedCharacterIds } }),
    session.history,
  );
  const leading = rankedCharacters[0];
  const likelyCharacters = rankedCharacters
    .slice(0, 20)
    .map(({ character }) => character);
  const nextQuestion = await findNextQuestion(
    session.askedQuestionIds,
    likelyCharacters,
  );
  const runnerUp = rankedCharacters[1];
  const confidentGuess =
    leading?.score >= GUESS_CONFIDENCE &&
    (!runnerUp || leading.score - runnerUp.score >= MIN_GUESS_MARGIN);
  const shouldGuess =
    session.history.length >= MIN_QUESTIONS_BEFORE_GUESS &&
    (session.rejectedCharacterIds.length > 0 ||
      confidentGuess ||
      session.history.length >= MAX_QUESTIONS ||
      !nextQuestion);

  if (shouldGuess) {
    const response = await guessState(session, leading?.character);
    return res.json(response);
  }

  if (!leading) fail(409, "No characters are available to guess.");
  if (!nextQuestion) {
    fail(409, "Not enough active questions remain to reach the minimum before guessing.");
  }
  const response = questionState(session, nextQuestion);
  await session.save();
  res.json(response);
}

export async function undoAnswer(req, res) {
  const session = await GameSession.findById(req.params.id);
  if (!session) fail(404, "Game session not found.");
  if (session.status === "finished") fail(409, "This game session is finished.");
  if (session.history.length === 0) fail(400, "There are no answers to undo.");

  const previousAnswer = session.history[session.history.length - 1];
  const question = await Question.findById(previousAnswer.questionId);
  if (!question) fail(409, "The question for this answer is no longer available.");

  const abandonedQuestionId = session.currentQuestionId;
  session.history.pop();
  if (
    abandonedQuestionId &&
    String(abandonedQuestionId) !== String(previousAnswer.questionId) &&
    !session.history.some(
      (answer) => String(answer.questionId) === String(abandonedQuestionId),
    )
  ) {
    session.askedQuestionIds = session.askedQuestionIds.filter(
      (id) => String(id) !== String(abandonedQuestionId),
    );
  }
  const response = questionState(session, question);
  response.questionCount = session.history.length + 1;
  await session.save();
  res.json(response);
}

export async function submitResult(req, res) {
  const { correct, action, characterId } = req.body ?? {};
  const session = await GameSession.findById(req.params.id);
  if (!session) fail(404, "Game session not found.");
  if (session.status !== "guess" || !session.currentGuessId) {
    fail(409, "This game session does not have a pending guess.");
  }
  if (typeof correct !== "boolean" && action !== "confirm" && action !== "reject") {
    fail(400, "Provide whether the guess was correct.");
  }

  const confirmed = correct === true || action === "confirm";
  if (characterId && String(characterId) !== String(session.currentGuessId)) {
    fail(400, "The character does not match the current guess.");
  }

  if (confirmed) {
    await Character.findByIdAndUpdate(session.currentGuessId, { $inc: { timesPlayed: 1 } });
    session.status = "finished";
    await session.save();
    return res.json({
      sessionId: session.id,
      status: "finished",
      done: true,
      questionCount: session.history.length,
    });
  }

  session.rejectedCharacterIds.push(session.currentGuessId);
  session.currentGuessId = undefined;
  const alternatives = await Character.find({
    _id: { $nin: session.rejectedCharacterIds },
  });
  const nextQuestion = await findNextQuestion(
    session.askedQuestionIds,
    alternatives,
  );
  if (!nextQuestion || alternatives.length === 0 || session.rejectedCharacterIds.length >= 2) {
    session.status = "finished";
    await session.save();
    return res.json({
      sessionId: session.id,
      status: "done",
      done: true,
      questionCount: session.history.length,
    });
  }

  const response = questionState(session, nextQuestion);
  await session.save();
  res.json(response);
}

export async function submitLearn(req, res) {
  const { name, question, answer } = req.body ?? {};
  const trimmedName = typeof name === "string" ? name.trim() : "";
  const trimmedQuestion = typeof question === "string" ? question.trim() : "";
  if (trimmedName.length < 2 || trimmedName.length > 80) {
    fail(400, "Character name must be between 2 and 80 characters.");
  }
  if (trimmedQuestion && (trimmedQuestion.length < 8 || trimmedQuestion.length > 160)) {
    fail(400, "The distinguishing question must be between 8 and 160 characters.");
  }
  if (answer !== 0 && answer !== 1) {
    fail(400, "The character answer must be 0 or 1.");
  }

  const session = await GameSession.findById(req.params.id);
  if (!session) fail(404, "Game session not found.");
  const submission = await Submission.create({
    name: trimmedName,
    question: trimmedQuestion || undefined,
    answer,
    history: session.history.map(({ questionId, value }) => ({ questionId, value })),
  });
  res.status(201).json({ submission });
}
