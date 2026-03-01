import express from "express";
import { createServer as createViteServer } from "vite";
import { WebSocketServer, WebSocket } from "ws";
import http from "http";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = process.env.DB_PATH || "habits.db";
const db = new Database(dbPath);

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE,
    email TEXT UNIQUE,
    password TEXT,
    avatar TEXT
  );
`);

// Migration: Add password column if it doesn't exist
try {
  db.exec("ALTER TABLE users ADD COLUMN password TEXT");
} catch (e) {
  // Column already exists, ignore
}

// Cleanup: Remove 'Anirudh' and any users without passwords (legacy/test data)
db.prepare("DELETE FROM users WHERE name = ? OR password IS NULL").run("Anirudh");

db.exec(`
  CREATE TABLE IF NOT EXISTS habits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category TEXT,
    name TEXT,
    description TEXT
  );

  CREATE TABLE IF NOT EXISTS daily_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    habit_id INTEGER,
    date TEXT,
    completed INTEGER DEFAULT 0,
    UNIQUE(user_id, habit_id, date)
  );

  CREATE TABLE IF NOT EXISTS friends (
    user_id INTEGER,
    friend_id INTEGER,
    PRIMARY KEY(user_id, friend_id),
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(friend_id) REFERENCES users(id)
  );
`);

// Seed Habits
db.exec("DELETE FROM habits");
const habits = [
  // Physical
  { category: "Physical", name: "Gym workout" },
  { category: "Physical", name: "Steps 8k+" },
  { category: "Physical", name: "Diet clean" },
  { category: "Physical", name: "Calorie deficit" },
  { category: "Physical", name: "Protein target" },
  { category: "Physical", name: "Sleep 7+ hours" },
  { category: "Physical", name: "Water 3L" },
  // Mental
  { category: "Mental", name: "Meditation (5-10 min)" },
  // Personality
  { category: "Personality", name: "No social media after X" }
];

const insertHabit = db.prepare("INSERT INTO habits (category, name) VALUES (?, ?)");
habits.forEach(h => insertHabit.run(h.category, h.name));

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server });

  app.use(express.json());

  // API Routes
  app.get("/api/users", (req, res) => {
    const users = db.prepare("SELECT id, name, email, avatar FROM users").all();
    res.json(users);
  });

  app.post("/api/signup", (req, res) => {
    const { name, email, password } = req.body;
    
    if (!name || !email || !password) {
      res.status(400).json({ error: "All fields (Name, Email, Password) are required." });
      return;
    }

    if (password.length < 6) {
      res.status(400).json({ error: "Password must be at least 6 characters long." });
      return;
    }

    try {
      // Check if user exists but has no password (legacy user)
      const existing = db.prepare("SELECT * FROM users WHERE email = ? OR name = ?").get(email, name);
      if (existing && !existing.password) {
        db.prepare("UPDATE users SET password = ?, email = ?, name = ? WHERE id = ?").run(password, email, name, existing.id);
        res.json({ id: existing.id, name, email });
        return;
      }

      const info = db.prepare("INSERT INTO users (name, email, password) VALUES (?, ?, ?)").run(name, email, password);
      res.json({ id: info.lastInsertRowid, name, email });
    } catch (e: any) {
      console.error("Signup error:", e.message);
      if (e.message.includes("UNIQUE constraint failed: users.email")) {
        res.status(400).json({ error: "Email address is already registered. Try logging in." });
      } else if (e.message.includes("UNIQUE constraint failed: users.name")) {
        res.status(400).json({ error: "Username is already taken. Please choose another." });
      } else {
        res.status(400).json({ error: `Registration failed: ${e.message}` });
      }
    }
  });

  app.post("/api/login", (req, res) => {
    const { email, password } = req.body;
    const user = db.prepare("SELECT id, name, email FROM users WHERE email = ? AND password = ?").get(email, password);
    if (user) {
      res.json(user);
    } else {
      res.status(401).json({ error: "Invalid credentials" });
    }
  });

  app.get("/api/habits", (req, res) => {
    const habits = db.prepare("SELECT * FROM habits").all();
    res.json(habits);
  });

  app.get("/api/logs/:date", (req, res) => {
    const { date } = req.params;
    const logs = db.prepare(`
      SELECT l.*, h.name as habit_name, h.category 
      FROM daily_logs l 
      JOIN habits h ON l.habit_id = h.id 
      WHERE l.date = ?
    `).all(date);
    res.json(logs);
  });

  app.post("/api/logs", (req, res) => {
    const { user_id, habit_id, date, completed } = req.body;
    db.prepare(`
      INSERT INTO daily_logs (user_id, habit_id, date, completed)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(user_id, habit_id, date) DO UPDATE SET completed = excluded.completed
    `).run(user_id, habit_id, date, completed ? 1 : 0);

    // Broadcast update
    broadcast({ type: "LOG_UPDATE", payload: { user_id, habit_id, date, completed } });
    res.json({ success: true });
  });

  app.get("/api/stats/:userId", (req, res) => {
    const { userId } = req.params;
    const stats = db.prepare(`
      SELECT l.date, h.category, COUNT(*) as total, SUM(l.completed) as completed
      FROM daily_logs l
      JOIN habits h ON l.habit_id = h.id
      WHERE l.user_id = ?
      GROUP BY l.date, h.category
      ORDER BY l.date DESC
    `).all(userId);
    res.json(stats);
  });

  app.get("/api/friends/:userId", (req, res) => {
    const { userId } = req.params;
    const friends = db.prepare(`
      SELECT u.* 
      FROM users u
      JOIN friends f ON u.id = f.friend_id
      WHERE f.user_id = ?
    `).all(userId);
    res.json(friends);
  });

  app.post("/api/friends", (req, res) => {
    const { user_id, friend_id } = req.body;
    try {
      db.prepare("INSERT INTO friends (user_id, friend_id) VALUES (?, ?)").run(user_id, friend_id);
      // Also make it mutual for simplicity in this social duel context
      db.prepare("INSERT OR IGNORE INTO friends (user_id, friend_id) VALUES (?, ?)").run(friend_id, user_id);
      res.json({ success: true });
    } catch (e) {
      res.status(400).json({ error: "Already friends or invalid user" });
    }
  });

  app.delete("/api/friends", (req, res) => {
    const { user_id, friend_id } = req.body;
    db.prepare("DELETE FROM friends WHERE (user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)").run(user_id, friend_id, friend_id, user_id);
    res.json({ success: true });
  });

  // WebSocket handling
  const clients = new Set<WebSocket>();
  wss.on("connection", (ws) => {
    clients.add(ws);
    ws.on("close", () => clients.delete(ws));
  });

  function broadcast(data: any) {
    const message = JSON.stringify(data);
    clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
  }

  app.get("/api/social/activity/:userId", (req, res) => {
    const { userId } = req.params;
    const activity = db.prepare(`
      SELECT l.date, u.name, u.id as user_id, COUNT(*) as completed_count
      FROM daily_logs l
      JOIN users u ON l.user_id = u.id
      JOIN friends f ON u.id = f.friend_id
      WHERE f.user_id = ? AND l.completed = 1
      GROUP BY l.date, u.id
      ORDER BY l.date DESC
    `).all(userId);
    res.json(activity);
  });

  // Vite integration
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  const portFromEnv = Number.parseInt(process.env.PORT || "", 10);
  const PORT = Number.isFinite(portFromEnv) ? portFromEnv : 3000;
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
