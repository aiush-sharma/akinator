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
  "Is your character a rapper?",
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
  { name: "Balen Shah", yes: [1, 10, 12, 13, 15, 19] },

  // Other notable people and fictional characters
  { name: "Marie Curie", yes: [1, 7, 13, 16] },
  { name: "Albert Einstein", yes: [1, 7, 10, 16] },
  { name: "Neil Armstrong", yes: [1, 7, 10, 16] },
  { name: "Taylor Swift", yes: [1, 13, 15] },
  { name: "Snoopy", yes: [5, 8, 9, 10] },
  { name: "Garfield", yes: [5, 8, 9, 10, 17] },
];

const WIKIPEDIA_API_URL = "https://en.wikipedia.org/w/api.php";
const WIKIPEDIA_BATCH_SIZE = 50;

if (characterSeeds.length !== 51) {
  throw new Error(
    `Expected 51 starter characters, found ${characterSeeds.length}.`,
  );
}

const names = characterSeeds.map(({ name }) => name);
if (new Set(names).size !== names.length) {
  throw new Error("Starter character names must be unique.");
}

function makeAvatarDataUrl(name) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("")
    .replace(
      /[&<>"']/g,
      (character) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&apos;",
        })[character],
    );
  const hue = [...name].reduce(
    (hash, character) => (hash * 31 + character.charCodeAt(0)) % 360,
    0,
  );
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="hsl(${hue},70%,38%)"/><stop offset="1" stop-color="hsl(${(hue + 55) % 360},75%,58%)"/></linearGradient></defs><rect width="200" height="200" rx="32" fill="url(%23bg)"/><circle cx="100" cy="100" r="72" fill="white" fill-opacity=".12"/><text x="100" y="115" text-anchor="middle" font-family="Arial,sans-serif" font-size="64" font-weight="700" fill="white">${initials}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

async function loadWikipediaImages(names) {
  const images = new Map();
  let rateLimited = false;

  for (let offset = 0; offset < names.length; offset += WIKIPEDIA_BATCH_SIZE) {
    const batch = names.slice(offset, offset + WIKIPEDIA_BATCH_SIZE);
    const params = new URLSearchParams({
      action: "query",
      format: "json",
      prop: "pageimages|info",
      inprop: "url",
      piprop: "thumbnail",
      pithumbsize: "400",
      redirects: "1",
      titles: batch.join("|"),
    });
    const response = await fetch(`${WIKIPEDIA_API_URL}?${params}`, {
      headers: { "User-Agent": "AkinatorSeed/1.0 (Wikipedia image lookup)" },
    });
    if (response.status === 429) {
      console.warn(
        "Wikipedia rate-limited image lookup; remaining seeds will use fallback images.",
      );
      rateLimited = true;
      break;
    }
    if (!response.ok) {
      throw new Error(
        `Wikipedia image lookup failed with HTTP ${response.status}.`,
      );
    }

    const payload = await response.json();
    const query = payload.query;
    if (!query?.pages) {
      throw new Error("Wikipedia image lookup returned an invalid response.");
    }

    const aliases = new Map(
      [...(query.normalized ?? []), ...(query.redirects ?? [])].map(
        ({ from, to }) => [from, to],
      ),
    );
    const pages = new Map(
      Object.values(query.pages).map((page) => [
        page.title.toLowerCase(),
        page,
      ]),
    );

    for (const name of batch) {
      let title = name;
      const visited = new Set();
      while (aliases.has(title) && !visited.has(title)) {
        visited.add(title);
        title = aliases.get(title);
      }

      const page = pages.get(title.toLowerCase());
      if (page?.thumbnail?.source && page.fullurl) {
        images.set(name, {
          imageUrl: page.thumbnail.source,
          imageSource: page.fullurl,
        });
      }
    }
  }

  if (rateLimited) {
    const missingImages = names.filter((name) => !images.has(name));
    console.warn(
      `Wikipedia lookup skipped for these seeds: ${missingImages.join(", ")}`,
    );
    return images;
  }

  for (const name of names) {
    if (images.has(name)) continue;

    await new Promise((resolve) => setTimeout(resolve, 1000));
    const params = new URLSearchParams({
      action: "query",
      format: "json",
      generator: "search",
      gsrnamespace: "0",
      gsrsearch: name,
      gsrlimit: "5",
      prop: "pageimages|info",
      inprop: "url",
      piprop: "thumbnail",
      pithumbsize: "400",
    });
    let response;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      response = await fetch(`${WIKIPEDIA_API_URL}?${params}`, {
        headers: { "User-Agent": "AkinatorSeed/1.0 (Wikipedia image lookup)" },
      });
      if (response.status !== 429) break;
      if (attempt === 2) {
        console.warn(
          `Wikipedia rate-limited image search for "${name}"; using a fallback image where needed.`,
        );
        break;
      }

      const retryAfter = Number(response.headers.get("retry-after"));
      const delayMs =
        Number.isFinite(retryAfter) && retryAfter > 0
          ? retryAfter * 1000
          : 2000 * (attempt + 1);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
    if (response.status === 429) {
      console.warn(
        `Wikipedia rate-limited image search for "${name}"; remaining seeds will use fallback images.`,
      );
      break;
    }
    if (!response.ok) {
      throw new Error(
        `Wikipedia image search failed for "${name}" with HTTP ${response.status}.`,
      );
    }

    const payload = await response.json();
    const pages = Object.values(payload.query?.pages ?? {}).sort(
      (left, right) => (left.index ?? 0) - (right.index ?? 0),
    );
    const page = pages.find(
      (candidate) => candidate.thumbnail?.source && candidate.fullurl,
    );
    if (page) {
      images.set(name, {
        imageUrl: page.thumbnail.source,
        imageSource: page.fullurl,
      });
    }
  }

  const missingImages = names.filter((name) => !images.has(name));
  if (missingImages.length > 0) {
    console.warn(
      `Using initials avatars for seeds without a Wikipedia thumbnail: ${missingImages.join(", ")}`,
    );
  }

  return images;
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
  const seedNames = characterSeeds.map(({ name }) => name);
  const existingCharacters = await Character.find({ name: { $in: seedNames } });
  const charactersByName = new Map(
    existingCharacters.map((character) => [character.name, character]),
  );
  const namesNeedingImages = characterSeeds
    .filter(({ name }) => {
      const character = charactersByName.get(name);
      return (
        !character?.imageUrl || character.imageUrl === makeAvatarDataUrl(name)
      );
    })
    .map(({ name }) => name);
  const wikipediaImages = await loadWikipediaImages(namesNeedingImages);

  let charactersAdded = 0;
  let profilesCompleted = 0;
  let wikipediaImagesApplied = 0;
  let fallbackAvatarsApplied = 0;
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
    const character = charactersByName.get(seed.name);
    const generatedAvatar = makeAvatarDataUrl(seed.name);
    const wikipediaImage = wikipediaImages.get(seed.name);
    const imageUrl = wikipediaImage?.imageUrl ?? generatedAvatar;

    if (!character) {
      await Character.create({
        name: seed.name,
        answers,
        imageUrl,
        ...(wikipediaImage ? { imageSource: wikipediaImage.imageSource } : {}),
      });
      charactersAdded += 1;
      if (wikipediaImage) wikipediaImagesApplied += 1;
      else fallbackAvatarsApplied += 1;
      continue;
    }

    let profileChanged = false;
    for (const [questionId, value] of Object.entries(answers)) {
      if (!character.answers.has(questionId)) {
        character.answers.set(questionId, value);
        profileChanged = true;
      }
    }
    const hasGeneratedAvatar = character.imageUrl === generatedAvatar;
    if (!character.imageUrl || hasGeneratedAvatar) {
      if (character.imageUrl !== imageUrl) {
        character.imageUrl = imageUrl;
        profileChanged = true;
        if (wikipediaImage) wikipediaImagesApplied += 1;
        else fallbackAvatarsApplied += 1;
      }
      if (
        wikipediaImage &&
        character.imageSource !== wikipediaImage.imageSource
      ) {
        character.imageSource = wikipediaImage.imageSource;
        profileChanged = true;
      }
    }
    if (profileChanged) {
      await character.save();
      profilesCompleted += 1;
    }
  }

  console.log(
    `Game data ready: ${questions.length} questions checked, ${charactersAdded} characters added, ${profilesCompleted} existing profiles completed, ${wikipediaImagesApplied} Wikipedia images applied, ${fallbackAvatarsApplied} fallback avatars applied.`,
  );
}

try {
  await seedGameData();
} finally {
  await mongoose.disconnect();
}
