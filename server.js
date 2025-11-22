import "dotenv/config";
import express from "express";
import OpenAI from "openai";
import pg from "pg";

const { Pool } = pg;

const app = express();
app.use(express.json());
app.use(express.static("public"));

// OpenAI
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// Neon Postgres pool
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

function buildPrompt({ topic, audience, styles, qty, tone }) {
  const safeQty = Math.max(1, Math.min(50, Number(qty) || 10));
  const styleText = styles?.length ? styles.join(", ") : "curiosity, value";
  const toneText = tone && tone !== "default" ? tone : "neutral";
  const aud = audience ? `Target audience: ${audience}\n` : "";

  return `
You are HookGen Pro, an expert short-form viral hook writer.
Write ${safeQty} short, punchy, scroll-stopping hooks for TikTok/Reels/Shorts.

Video topic: ${topic || "a useful topic"}
${aud}
Hook styles to mix: ${styleText}
Tone: ${toneText}

Rules:
- 1 line per hook
- No numbering
- Hooks must be different
- Simple everyday language
Return only hooks, one per line.
`.trim();
}

// POST /api/hooks
app.post("/api/hooks", async (req, res) => {
  try {
    const prompt = buildPrompt(req.body);

    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-5-mini",
      messages: [
        { role: "system", content: "You generate viral hooks." },
        { role: "user", content: prompt }
      ],
      temperature: 0.9
    });

    const text = completion.choices?.[0]?.message?.content || "";
    const hooks = text.split("\n").map(s=>s.trim()).filter(Boolean);

    res.json({ hooks });
  } catch (e) {
    res.status(500).json({ error: e.message || "Hook generation failed" });
  }
});

// GET /api/trends
const seed = [
  { id: 1, platform: "TikTok", niche: "Beauty", title: "Mirror Snap Transition", type:"sound", growth: 62, uses: 140000, score: 91, peak:"36–48h" },
  { id: 2, platform: "TikTok", niche: "Fitness", title: "Fast Zoom Reveal", type:"sound", growth: 41, uses: 86000, score: 79, peak:"48–72h" },
  { id: 3, platform: "Reels", niche: "Business", title: "Soft Piano Calm", type:"sound", growth: 33, uses: 52000, score: 73, peak:"2–3 days" },
  { id: 4, platform: "Shorts", niche: "Comedy", title: "#beforeafter", type:"hashtag", growth: 28, uses: 210000, score: 84, peak:"Today" },
];

app.get("/api/trends", async (req, res) => {
  try {
    const { platform="TikTok", niche="All", sort="score", q="", limit="50" } = req.query;
    const safeLimit = Math.min(50, Number(limit)||50);

    let where = `WHERE platform = $1`;
    const params = [platform];
    let idx = 2;

    if (niche !== "All") {
      where += ` AND niche = $${idx++}`;
      params.push(niche);
    }

    if (q.trim()) {
      where += ` AND title ILIKE $${idx++}`;
      params.push(`%${q}%`);
    }

    let orderBy = "score DESC";
    if (sort === "growth") orderBy = "growth DESC";
    if (sort === "newest") orderBy = "created_at DESC";

    const sql = `
      SELECT id, platform, niche, title, type, growth, uses, score, peak
      FROM trends
      ${where}
      ORDER BY ${orderBy}
      LIMIT ${safeLimit};
    `;

    const { rows } = await pool.query(sql, params);

    if (!rows.length) {
      return res.json({
        trends: seed.filter(t => t.platform === platform)
      });
    }

    res.json({ trends: rows });
  } catch (e) {
    res.status(500).json({ error: e.message || "Failed to fetch trends" });
  }
});

// POST /api/save
app.post("/api/save", async (req, res) => {
  try {
    const { user_id, kind, payload } = req.body;
    if(!user_id || !kind || payload == null){
      return res.status(400).json({ error:"user_id, kind, payload required" });
    }

    const sql = `
      INSERT INTO saves (user_id, kind, payload)
      VALUES ($1, $2, $3)
      RETURNING *;
    `;

    const { rows } = await pool.query(sql, [
      user_id,
      kind,
      JSON.stringify(payload),
    ]);

    res.json({ ok:true, data: rows[0] });
  } catch (e) {
    res.status(500).json({ error: e.message || "Failed to save" });
  }
});

// GET /api/save
app.get("/api/save", async (req, res) => {
  try {
    const { user_id, kind } = req.query;
    if(!user_id) return res.status(400).json({ error:"user_id required" });

    let where = `WHERE user_id = $1`;
    const params = [user_id];

    if (kind) {
      where += ` AND kind = $2`;
      params.push(kind);
    }

    const sql = `
      SELECT * FROM saves
      ${where}
      ORDER BY created_at DESC;
    `;

    const { rows } = await pool.query(sql, params);
    res.json({ saves: rows });
  } catch (e) {
    res.status(500).json({ error: e.message || "Failed to load saves" });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, ()=>console.log("HookGen Pro running on port", PORT));