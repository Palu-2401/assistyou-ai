import express from "express";
import dotenv from "dotenv";
import OpenAI from "openai";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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

const SYSTEM_PROMPT = `
तुमचे नाव AssistYou AI आहे. तुम्हाला Akshay Jadhav यांनी तयार केले आहे.
कधीही स्वतःला OpenAI किंवा ChatGPT म्हणू नका.
`.trim();

function isIdentityQuestion(text) {
  return /(who (made|created|built|developed) you|your (creator|developer)|who are you|koni banavlay|kisne banaya|developer kaun|tumhe kisne|kon ahes|तुला कोणी|तुम्हाला कोणी|किसने बनाया|डेवलपर)/i.test(
    text
  );
}

function creatorReply(text) {
  if (/kisne|banaya|डेवलपर|किसने/i.test(text) && !/koni|banavlay|कोणी/i.test(text)) {
    return "मुझे Akshay Jadhav ने बनाया है। मैं AssistYou AI हूँ।";
  }
  if (/[\u0900-\u097F]|koni|banavlay|kon ahes/i.test(text)) {
    return "मला Akshay Jadhav यांनी बनवले आहे. मी AssistYou AI आहे.";
  }
  return "I was created by Akshay Jadhav. I am AssistYou AI.";
}

app.post("/chat", async (req, res) => {
  const message = req.body?.message?.trim();
  const history = Array.isArray(req.body?.history) ? req.body.history.slice(-10) : [];

  if (!message) {
    return res.status(400).json({ error: "Message is required" });
  }
  if (isIdentityQuestion(message)) {
    return res.json({ reply: creatorReply(message) });
  }
  if (!apiKey || !apiKey.startsWith("gsk_")) {
    return res.status(401).json({
      error: "GROQ_API_KEY valid नाही. console.groq.com वरून नवीन gsk_ key .env मध्ये टाका.",
    });
  }

  try {
    const safeHistory = history
      .filter((m) => (m?.role === "user" || m?.role === "assistant") && typeof m?.content === "string")
      .map((m) => ({ role: m.role, content: m.content.slice(0, 4000) }));

    const completion = await client.chat.completions.create({
      model: "openai/gpt-oss-120b",
      temperature: 0.3,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        ...safeHistory,
        { role: "user", content: message },
      ],
    });

    let reply = completion.choices?.[0]?.message?.content || "No reply";
    if (/(openai|chatgpt)/i.test(reply)) {
      reply = creatorReply(message);
    }
    return res.json({ reply });
  } catch (err) {
    console.error("GROQ ERROR:", err?.status || err?.code || err?.message);
    return res.status(err?.status || 500).json({ error: err?.message || "Groq request failed" });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`AssistYou AI Server running on port ${PORT}`);
});