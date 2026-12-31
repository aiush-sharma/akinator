import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "./lib/db.js";
import Character from "./schema/Character.js";
import Question from "./schema/Question.js";

const questionTexts = [
  "Is your character a real person?",
  "Is your character from a video game?",
  "Is your character a magic user?",
  "Does your character have superpowers?",
  "Is your character an animal?",
  "Is your character known for playing a sport?",
  "Is your character associated with science or technology?",
  "Is your character from a book, movie, or TV series?",
  "Is your character fictional?",
  "Is your character male?",
  "Is your character from an anime or manga?",
  "Is your character a politician or head of state?",
  "Is your character an actor or performer?",
  "Is your character known for comedy?",
  "Is your character known for music?",
  "Is your character a historical figure?",
  "Is your character from a TV series?",
  "Is your character a villain?",
];

const characterSeeds = [
  { name: "Ada Lovelace", yes: [1, 7, 16] },
  { name: "Lionel Messi", yes: [1, 6, 13] },
  { name: "The Wandering Wizard", yes: [3, 8, 9, 10, 17] },
  { name: "The Space Robot", yes: [2, 4, 7, 8, 9] },
  { name: "The Fox Detective", yes: [5, 8, 9, 14, 17] },
  { name: "The Young Superhero", yes: [4, 8, 9, 10, 17] },

  // Anime and manga
  { name: "Naruto Uzumaki", yes: [4, 8, 9, 10, 11, 17] },
  { name: "Son Goku", yes: [4, 8, 9, 10, 11, 17] },
  { name: "Pikachu", yes: [2, 4, 5, 8, 9, 11, 17] },
  { name: "Sailor Moon", yes: [3, 4, 8, 9, 11, 17] },
  { name: "Monkey D. Luffy", yes: [4, 8, 9, 10, 11, 17] },
  { name: "Light Yagami", yes: [8, 9, 10, 11, 17] },
  { name: "Ash Ketchum", yes: [2, 8, 9, 10, 11, 17] },
  { name: "Tanjiro Kamado", yes: [4, 8, 9, 10, 11, 17] },

  // Fictional characters
  { name: "Sherlock Holmes", yes: [8, 9, 10, 17] },
  { name: "Harry Potter", yes: [3, 8, 9, 10, 17] },
  { name: "Batman", yes: [8, 9, 10, 17] },
  { name: "Spider-Man", yes: [4, 8, 9, 10, 17] },
  { name: "Elsa", yes: [3, 4, 8, 9, 17] },
  { name: "Darth Vader", yes: [4, 8, 9, 10, 17, 18] },
  { name: "Mario", yes: [2, 8, 9, 10] },
  { name: "Link", yes: [2, 8, 9, 10] },

  // Sports figures and sports characters
  { name: "Cristiano Ronaldo", yes: [1, 6, 13] },
  { name: "Serena Williams", yes: [1, 6, 13] },
  { name: "Michael Jordan", yes: [1, 6, 13, 16] },
  { name: "LeBron James", yes: [1, 6, 13] },
  { name: "Usain Bolt", yes: [1, 6, 13] },
  { name: "Simone Biles", yes: [1, 6, 13] },
  { name: "Rocky Balboa", yes: [6, 8, 9, 10] },
  { name: "Dwayne Johnson", yes: [1, 6, 13, 17] },

  // Actors and comedians
  { name: "Charlie Chaplin", yes: [1, 13, 14, 15, 16] },
  { name: "Rowan Atkinson", yes: [1, 13, 14] },
  { name: "Jim Carrey", yes: [1, 13, 14] },
  { name: "Robin Williams", yes: [1, 13, 14] },
  { name: "Tina Fey", yes: [1, 13, 14, 17] },
  { name: "Kevin Hart", yes: [1, 13, 14] },
  { name: "Jackie Chan", yes: [1, 6, 13] },
  { name: "Mr. Bean", yes: [8, 9, 10, 13, 14, 17] },

  // Politicians and historical leaders
  { name: "Barack Obama", yes: [1, 12] },
  { name: "Abraham Lincoln", yes: [1, 12, 16] },
  { name: "Nelson Mandela", yes: [1, 12, 16] },
  { name: "Winston Churchill", yes: [1, 10, 12, 16] },
  { name: "Cleopatra", yes: [1, 12, 16] },
  { name: "Jacinda Ardern", yes: [1, 12] },
  { name: "Balen Shah", yes: [1, 10, 12, 13, 15] },

  // Other notable people and fictional characters
  { name: "Marie Curie", yes: [1, 7, 13, 16] },
  { name: "Albert Einstein", yes: [1, 7, 10, 16] },
  { name: "Neil Armstrong", yes: [1, 7, 10, 16] },
  { name: "Taylor Swift", yes: [1, 13, 15] },
  { name: "Snoopy", yes: [5, 8, 9, 10] },
  { name: "Garfield", yes: [5, 8, 9, 10, 17] },
];

if (characterSeeds.length !== 51) {
  throw new Error(
    `Expected 51 starter characters, found ${characterSeeds.length}.`,
  );
}

const names = characterSeeds.map(({ name }) => name);
if (new Set(names).size !== names.length) {
  throw new Error("Starter character names must be unique.");
}

for (const seed of characterSeeds) {
  if (
    seed.yes.some(
      (number) =>
        !Number.isInteger(number) ||
        number < 1 ||
        number > questionTexts.length,
    )
  ) {
    throw new Error(
      `Invalid question index in the answer profile for ${seed.name}.`,
    );
  }
}

async function seedGameData() {
  await connectDB();

  for (const text of questionTexts) {
    let question = await Question.findOne({ text });
    if (!question) question = await Question.create({ text, active: true });
  }
  const questions = await Question.find({});
  const starterQuestionIndex = new Map(
    questionTexts.map((text, index) => [text, index + 1]),
  );

  let charactersAdded = 0;
  let profilesCompleted = 0;
  for (const seed of characterSeeds) {
    const yesAnswers = new Set(seed.yes);
    const answers = Object.fromEntries(
      questions.map((question) => [
        question.id,
        starterQuestionIndex.has(question.text)
          ? Number(yesAnswers.has(starterQuestionIndex.get(question.text)))
          : 0.5,
      ]),
    );
    const character = await Character.findOne({ name: seed.name });

    if (!character) {
      await Character.create({ name: seed.name, answers });
      charactersAdded += 1;
      continue;
    }

    let profileChanged = false;
    for (const [questionId, value] of Object.entries(answers)) {
      if (!character.answers.has(questionId)) {
        character.answers.set(questionId, value);
        profileChanged = true;
      }
    }
    if (profileChanged) {
      await character.save();
      profilesCompleted += 1;
    }
  }

  console.log(
    `Game data ready: ${questions.length} questions checked, ${charactersAdded} characters added, ${profilesCompleted} existing profiles completed.`,
  );
}

try {
  await seedGameData();
} finally {
  await mongoose.disconnect();
}
