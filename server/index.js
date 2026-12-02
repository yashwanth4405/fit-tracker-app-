import express from "express";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

// =====================================
// LOAD ENVIRONMENT VARIABLES
// =====================================

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({
  path: path.join(__dirname, ".env"),
});

// =====================================
// EXPRESS SERVER
// =====================================

const app = express();
const PORT = 3001;

app.use(express.json({ limit: "10kb" }));

// =====================================
// CORS CONFIGURATION
// =====================================

const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  "http://localhost:5175",
];

app.use((req, res, next) => {
  const origin = req.headers.origin;

  if (origin && allowedOrigins.includes(origin)) {
    res.header("Access-Control-Allow-Origin", origin);
  }

  res.header("Vary", "Origin");
  res.header("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  next();
});

// =====================================
// GEMINI API KEY VALIDATION
// =====================================

const apiKey = process.env.GEMINI_API_KEY?.trim();

if (!apiKey) {
  console.error("GEMINI_API_KEY is missing or empty.");
  process.exit(1);
}

// =====================================
// INITIALIZE GEMINI
// =====================================

const ai = new GoogleGenAI({ apiKey });

// =====================================
// RETRY HELPER
// =====================================

const sleep = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

async function generateAIResponse(message) {
  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      console.log(`Gemini attempt ${attempt}/${maxAttempts}`);

      const response = await ai.models.generateContent({
        // Keep the current model for this test.
         model: "gemini-3.6-flash",
        contents: `You are HabitPilot AI AI, a friendly personal habit coach.

Help users:
- Build healthy daily habits.
- Stay consistent.
- Improve productivity.
- Track their progress.
- Achieve realistic goals.

Give simple, practical and encouraging advice.

User message: ${message}`,
      });

      if (!response.text) {
        throw new Error("Gemini returned an empty response.");
      }

      return response.text;

    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);

      console.error(`Gemini attempt ${attempt} failed:`, errorMessage);

      // Retry only temporary server or rate-limit errors.
      const isTemporaryError =
        /503|UNAVAILABLE|high demand|429|RESOURCE_EXHAUSTED|500|INTERNAL/i.test(
          errorMessage
        );

      if (!isTemporaryError || attempt === maxAttempts) {
        throw error;
      }

      await sleep(attempt * 2000);
    }
  }

  throw new Error("AI service is temporarily unavailable.");
}

// =====================================
// BACKEND HEALTH CHECK
// =====================================

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "HabitPilot AI AI backend is running!",
  });
});

// =====================================
// AI COACH API
// =====================================

app.post("/api/coach", async (req, res) => {
  try {
    const { message } = req.body || {};

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        success: false,
        error: "Please provide a message.",
      });
    }

    if (message.length > 2000) {
      return res.status(400).json({
        success: false,
        error: "Message is too long. Maximum 2000 characters.",
      });
    }

    console.log("AI Coach request received.");

    const reply = await generateAIResponse(message.trim());

    console.log("AI Coach response generated successfully.");

    return res.status(200).json({
      success: true,
      reply,
    });

  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : String(error);

    console.error("Gemini API error:", errorMessage);

    return res.status(503).json({
      success: false,
      error: "AI Coach is temporarily unavailable. Please try again.",
    });
  }
});

// =====================================
// UNKNOWN ROUTES
// =====================================

app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: "API route not found.",
  });
});

// =====================================
// START SERVER
// =====================================

app.listen(PORT, () => {
  console.log(
    `HabitPilot AI AI backend running at http://localhost:${PORT}`
  );
});