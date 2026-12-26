@'
const express = require("express");
const dotenv = require("dotenv");
const OpenAI = require("openai");
const path = require("path");

dotenv.config({ path: path.join(__dirname, ".env"), override: true });

const app = express();
app.use(express.json());
app.use(express.static(__dirname));

const apiKey = (process.env.GROQ_API_KEY || "").trim();
console.log("KEY LOADED:", apiKey ? `${apiKey.slice(0, 6)}... (len=${apiKey.length})` : "MISSING");

const client = new OpenAI({
  apiKey,
  baseURL: "https://api.groq.com/openai/v1",
  timeout: 15000,
});

app.post("/chat", async (req, res) => {
  const message = req.body?.message?.trim();
  if (!message) {
    return res.status(400).json({ error: "Message is required" });
  }
  if (!apiKey || !apiKey.startsWith("gsk_")) {
    return res.status(401).json({
      error: "GROQ_API_KEY valid नाही. console.groq.com वरून नवीन gsk_ key .env मध्ये टाका.",
    });
  }
  try {
    const completion = await client.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [{ role: "user", content: message }],
    });
    return res.json({ reply: completion.choices?.[0]?.message?.content || "No reply" });
  } catch (err) {
    console.error("GROQ ERROR:", err?.status || err?.code || err?.message);
    return res.status(err?.status || 500).json({ error: err?.message || "Groq request failed" });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`AssistYou AI Server running on port ${PORT}`);
});