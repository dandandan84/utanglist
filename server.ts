import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  const CF_ACCOUNT_ID = process.env.CLOUDFLARE_ACCOUNT_ID;
  const CF_API_TOKEN = process.env.CLOUDFLARE_API_TOKEN;
  const CF_D1_ID = process.env.CLOUDFLARE_D1_DATABASE_ID;

  const cfQuery = async (sql: string, params: any[] = []) => {
    if (!CF_ACCOUNT_ID || !CF_API_TOKEN || !CF_D1_ID) {
      throw new Error("Cloudflare configuration is missing. Please set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN in the Secrets panel.");
    }

    try {
      const response = await fetch(
        `https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT_ID}/d1/databases/${CF_D1_ID}/query`,
        {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${CF_API_TOKEN}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            sql,
            params,
          }),
        }
      );

      const data = await response.json();
      if (!data.success) {
        throw new Error(data.errors?.[0]?.message || "Cloudflare D1 Query Failed");
      }
      return data.result[0];
    } catch (error: any) {
      console.error("D1 Connection Error:", error.message);
      throw error;
    }
  };

  // API Routes
  app.get("/api/init", async (req, res) => {
    try {
      await cfQuery(`
        CREATE TABLE IF NOT EXISTS utang (
          id TEXT PRIMARY KEY,
          item TEXT NOT NULL,
          amount REAL NOT NULL,
          status TEXT NOT NULL,
          createdAt INTEGER NOT NULL
        )
      `);
      res.json({ success: true, message: "Database initialized" });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/utang", async (req, res) => {
    try {
      const result = await cfQuery("SELECT * FROM utang ORDER BY createdAt DESC");
      res.json(result.results || []);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/utang", async (req, res) => {
    try {
      const { id, item, amount, status, createdAt } = req.body;
      await cfQuery(
        "INSERT INTO utang (id, item, amount, status, createdAt) VALUES (?, ?, ?, ?, ?)",
        [id, item, amount, status, createdAt]
      );
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.patch("/api/utang/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body;
      await cfQuery("UPDATE utang SET status = ? WHERE id = ?", [status, id]);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.delete("/api/utang/:id", async (req, res) => {
    try {
      const { id } = req.params;
      await cfQuery("DELETE FROM utang WHERE id = ?", [id]);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
