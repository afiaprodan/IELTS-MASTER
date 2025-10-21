const { OpenAI } = require("openai");

const openai = new OpenAI({
  baseURL: process.env.OPENAI_BASE_URL || "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENAI_API_KEY,
  defaultHeaders: {
    "HTTP-Referer": "",
    "X-Title": "",
  },
});
const AI_MODEL = process.env.OPENAI_AI_MODEL || "gpt-4o-mini";

module.exports = { openai, AI_MODEL };
