import "dotenv/config";
import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import path from "node:path";
import { fileURLToPath } from "node:url";
import crypto from "node:crypto";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "2mb" }));
app.use("/api/", rateLimit({ windowMs: 60_000, limit: 30 }));
app.use(express.static(path.join(__dirname, "public")));

const allowedModels = new Set(["gemini-2.5-flash", "gemini-2.5-pro"]);
const packs = { starter: 500, creator: 1500, unlimited: 5000 };

app.get("/api/health", (_req, res) => res.json({ ok: true, geminiConfigured: Boolean(process.env.GEMINI_API_KEY) }));

app.post("/api/generate", async (req, res) => {
  try {
    const { messages, model = "gemini-2.5-flash", temperature = 0.7, maxOutputTokens = 4096, systemInstruction = "", responseFormat = "text" } = req.body ?? {};
    if (!process.env.GEMINI_API_KEY) return res.status(503).json({ error: "Gemini is not configured. Add GEMINI_API_KEY to your server .env file." });
    if (!allowedModels.has(model)) return res.status(400).json({ error: "Unsupported model." });
    if (!Array.isArray(messages) || !messages.length || messages.length > 40) return res.status(400).json({ error: "Provide 1–40 conversation messages." });
    const contents = messages.map(m => ({
      role: m.role === "model" ? "model" : "user",
      parts: [{ text: String(m.text ?? "").slice(0, 30000) }]
    }));
    const body = {
      contents,
      generationConfig: {
        temperature: Math.max(0, Math.min(2, Number(temperature) || 0.7)),
        maxOutputTokens: Math.max(256, Math.min(8192, Number(maxOutputTokens) || 4096)),
        ...(responseFormat === "json" ? { responseMimeType: "application/json" } : {})
      },
      ...(systemInstruction ? { systemInstruction: { parts: [{ text: String(systemInstruction).slice(0, 10000) }] } } : {})
    };
    const upstream = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(90000)
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) return res.status(upstream.status).json({ error: data?.error?.message || "Gemini request failed." });
    const text = data?.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") || "";
    if (!text) return res.status(502).json({ error: "The model returned an empty response." });
    res.json({ text, usage: data.usageMetadata ?? null });
  } catch (e) {
    res.status(500).json({ error: e.name === "TimeoutError" ? "Gemini request timed out. Please retry." : "Unexpected server error." });
  }
});

// Fail closed: screenshots and user-entered TIDs are not proof of settlement.
// Add a provider's signed server-to-server verification API before enabling credit grants.
app.post("/api/payments/verify", (_req, res) => {
  res.status(503).json({
    verified: false,
    error: "Live merchant verification is not configured. No credits were added. Connect an official provider API and signed webhook first."
  });
});

// Example webhook boundary. This intentionally grants nothing until a provider-specific
// signature, amount, currency, merchant account, and unique transaction are validated.
app.post("/api/payments/webhook", (_req, res) => {
  res.status(501).json({ received: false, error: "Provider-specific signed webhook adapter is not configured." });
});

app.get("*", (_req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));
const port = Number(process.env.PORT) || 3000;
app.listen(port, () => console.log(`Nexora AI Studio running at http://localhost:${port}`));
