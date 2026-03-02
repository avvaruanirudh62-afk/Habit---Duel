import express from "express";
import { createServer as createViteServer } from "vite";
import { WebSocketServer, WebSocket } from "ws";
import http from "http";
import { Pool } from "pg";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is required. Use a hosted Postgres connection string.");
}

const normalizedDatabaseUrl = (() => {
  try {
    const parsed = new URL(databaseUrl);
    parsed.searchParams.delete("sslmode");
    parsed.searchParams.delete("sslcert");
    parsed.searchParams.delete("sslkey");
    parsed.searchParams.delete("sslrootcert");
    parsed.searchParams.delete("sslcrl");
    parsed.searchParams.delete("uselibpqcompat");
    return parsed.toString();
  } catch {
    return databaseUrl;
  }
})();

const shouldUseSSL =
  process.env.PGSSLMODE === "require" ||
  (process.env.NODE_ENV === "production" && process.env.PGSSLMODE !== "disable");

const pool = new Pool({
  connectionString: normalizedDatabaseUrl,
  ssl: shouldUseSSL ? { rejectUnauthorized: false } : undefined,
});

const habits = [
  { category: "Physical", name: "Gym workout" },
  { category: "Physical", name: "Steps 8k+" },
  { category: "Physical", name: "Diet clean" },
  { category: "Physical", name: "Calorie deficit" },
  { category: "Physical", name: "Protein target" },
  { category: "Physical", name: "Sleep 7+ hours" },
  { category: "Physical", name: "Water 3L" },
  { category: "Mental", name: "Meditation (5-10 min)" },
  { category: "Personality", name: "No social media after X" },
] as const;

async function initializeDatabase() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        avatar TEXT
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS habits (
        id SERIAL PRIMARY KEY,
        category TEXT NOT NULL,
        name TEXT NOT NULL,
        description TEXT,
        UNIQUE(category, name)
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS daily_logs (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        habit_id INTEGER NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
        date DATE NOT NULL,
        completed BOOLEAN NOT NULL DEFAULT false,
        UNIQUE(user_id, habit_id, date)
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS friends (
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        friend_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        PRIMARY KEY(user_id, friend_id),
        CHECK (user_id <> friend_id)
      );
    `);

    for (const habit of habits) {
      await client.query(
        `
          INSERT INTO habits (category, name)
          VALUES ($1, $2)
          ON CONFLICT (category, name) DO NOTHING
        `,
        [habit.category, habit.name],
      );
    }

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function startServer() {
  await initializeDatabase();

  const app = express();
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server });

  app.use(express.json());

  const clients = new Set<WebSocket>();
  wss.on("connection", (ws) => {
    clients.add(ws);
    ws.on("close", () => clients.delete(ws));
  });

  function broadcast(data: unknown) {
    const message = JSON.stringify(data);
    clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
  }

  app.get("/api/users", async (_req, res) => {
    try {
      const { rows } = await pool.query("SELECT id, name, email, avatar FROM users ORDER BY id ASC");
      res.json(rows);
    } catch (error) {
      console.error("Users fetch error:", error);
      res.status(500).json({ error: "Failed to fetch users" });
    }
  });

  app.post("/api/signup", async (req, res) => {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      res.status(400).json({ error: "All fields (Name, Email, Password) are required." });
      return;
    }

    if (typeof password !== "string" || password.length < 6) {
      res.status(400).json({ error: "Password must be at least 6 characters long." });
      return;
    }

    try {
      const { rows } = await pool.query(
        `
          INSERT INTO users (name, email, password)
          VALUES ($1, $2, $3)
          RETURNING id, name, email
        `,
        [name, email, password],
      );

      res.json(rows[0]);
    } catch (error: any) {
      console.error("Signup error:", error?.message || error);

      if (error?.code === "23505") {
        const detail = String(error?.detail || "").toLowerCase();
        if (detail.includes("email")) {
          res.status(400).json({ error: "Email address is already registered. Try logging in." });
          return;
        }
        if (detail.includes("name")) {
          res.status(400).json({ error: "Username is already taken. Please choose another." });
          return;
        }
      }

      res.status(400).json({ error: `Registration failed: ${error?.message || "unknown error"}` });
    }
  });

  app.post("/api/login", async (req, res) => {
    const { email, password } = req.body;

    try {
      const { rows } = await pool.query(
        "SELECT id, name, email FROM users WHERE email = $1 AND password = $2",
        [email, password],
      );

      if (rows.length > 0) {
        res.json(rows[0]);
        return;
      }

      res.status(401).json({ error: "Invalid credentials" });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ error: "Login failed" });
    }
  });

  app.get("/api/habits", async (_req, res) => {
    try {
      const { rows } = await pool.query("SELECT * FROM habits ORDER BY id ASC");
      res.json(rows);
    } catch (error) {
      console.error("Habits fetch error:", error);
      res.status(500).json({ error: "Failed to fetch habits" });
    }
  });

  app.get("/api/logs/:date", async (req, res) => {
    const { date } = req.params;

    try {
      const { rows } = await pool.query(
        `
          SELECT
            l.id,
            l.user_id,
            l.habit_id,
            l.date::text AS date,
            l.completed::int AS completed,
            h.name AS habit_name,
            h.category
          FROM daily_logs l
          JOIN habits h ON l.habit_id = h.id
          WHERE l.date = $1::date
        `,
        [date],
      );

      res.json(rows);
    } catch (error) {
      console.error("Logs fetch error:", error);
      res.status(500).json({ error: "Failed to fetch logs" });
    }
  });

  app.post("/api/logs", async (req, res) => {
    const { user_id, habit_id, date, completed } = req.body;
    const userId = Number(user_id);
    const habitId = Number(habit_id);

    if (!Number.isInteger(userId) || !Number.isInteger(habitId) || !date) {
      res.status(400).json({ error: "Invalid log payload" });
      return;
    }

    try {
      const existing = await pool.query(
        `
          SELECT completed::int AS completed
          FROM daily_logs
          WHERE user_id = $1 AND habit_id = $2 AND date = $3::date
        `,
        [userId, habitId, date],
      );

      const previousCompleted = existing.rows[0]?.completed ?? 0;
      const nextCompleted = completed ? 1 : 0;

      await pool.query(
        `
          INSERT INTO daily_logs (user_id, habit_id, date, completed)
          VALUES ($1, $2, $3::date, $4::boolean)
          ON CONFLICT(user_id, habit_id, date)
          DO UPDATE SET completed = EXCLUDED.completed
        `,
        [userId, habitId, date, nextCompleted === 1],
      );

      broadcast({
        type: "LOG_UPDATE",
        payload: {
          user_id: userId,
          habit_id: habitId,
          date,
          completed: nextCompleted,
          previous_completed: previousCompleted,
        },
      });

      res.json({ success: true });
    } catch (error) {
      console.error("Log upsert error:", error);
      res.status(500).json({ error: "Failed to update log" });
    }
  });

  app.delete("/api/logs", async (req, res) => {
    const { user_id, habit_id, date } = req.body;
    const userId = Number(user_id);
    const habitId = Number(habit_id);

    if (!Number.isInteger(userId) || !Number.isInteger(habitId) || !date) {
      res.status(400).json({ error: "Invalid log payload" });
      return;
    }

    try {
      const existing = await pool.query(
        `
          SELECT completed::int AS completed
          FROM daily_logs
          WHERE user_id = $1 AND habit_id = $2 AND date = $3::date
        `,
        [userId, habitId, date],
      );

      await pool.query(
        "DELETE FROM daily_logs WHERE user_id = $1 AND habit_id = $2 AND date = $3::date",
        [userId, habitId, date],
      );

      broadcast({
        type: "LOG_DELETE",
        payload: {
          user_id: userId,
          habit_id: habitId,
          date,
          was_completed: existing.rows[0]?.completed ?? 0,
        },
      });

      res.json({ success: true });
    } catch (error) {
      console.error("Log delete error:", error);
      res.status(500).json({ error: "Failed to delete log" });
    }
  });

  app.get("/api/stats/:userId", async (req, res) => {
    const userId = Number(req.params.userId);

    if (!Number.isInteger(userId)) {
      res.status(400).json({ error: "Invalid user id" });
      return;
    }

    try {
      const { rows } = await pool.query(
        `
          SELECT
            l.date::text AS date,
            h.category,
            COUNT(*)::int AS total,
            COALESCE(SUM(l.completed::int), 0)::int AS completed
          FROM daily_logs l
          JOIN habits h ON l.habit_id = h.id
          WHERE l.user_id = $1
          GROUP BY l.date, h.category
          ORDER BY l.date DESC
        `,
        [userId],
      );

      res.json(rows);
    } catch (error) {
      console.error("Stats fetch error:", error);
      res.status(500).json({ error: "Failed to fetch stats" });
    }
  });

  app.get("/api/friends/:userId", async (req, res) => {
    const userId = Number(req.params.userId);

    if (!Number.isInteger(userId)) {
      res.status(400).json({ error: "Invalid user id" });
      return;
    }

    try {
      const { rows } = await pool.query(
        `
          SELECT u.id, u.name, u.email, u.avatar
          FROM users u
          JOIN friends f ON u.id = f.friend_id
          WHERE f.user_id = $1
          ORDER BY u.name ASC
        `,
        [userId],
      );

      res.json(rows);
    } catch (error) {
      console.error("Friends fetch error:", error);
      res.status(500).json({ error: "Failed to fetch friends" });
    }
  });

  app.post("/api/friends", async (req, res) => {
    const { user_id, friend_id } = req.body;
    const userId = Number(user_id);
    const friendId = Number(friend_id);

    if (!Number.isInteger(userId) || !Number.isInteger(friendId) || userId === friendId) {
      res.status(400).json({ error: "Invalid friend request" });
      return;
    }

    try {
      await pool.query("INSERT INTO friends (user_id, friend_id) VALUES ($1, $2) ON CONFLICT DO NOTHING", [
        userId,
        friendId,
      ]);
      await pool.query("INSERT INTO friends (user_id, friend_id) VALUES ($1, $2) ON CONFLICT DO NOTHING", [
        friendId,
        userId,
      ]);

      res.json({ success: true });
    } catch (error) {
      console.error("Friend add error:", error);
      res.status(400).json({ error: "Already friends or invalid user" });
    }
  });

  app.delete("/api/friends", async (req, res) => {
    const { user_id, friend_id } = req.body;
    const userId = Number(user_id);
    const friendId = Number(friend_id);

    if (!Number.isInteger(userId) || !Number.isInteger(friendId)) {
      res.status(400).json({ error: "Invalid friend request" });
      return;
    }

    try {
      await pool.query(
        "DELETE FROM friends WHERE (user_id = $1 AND friend_id = $2) OR (user_id = $2 AND friend_id = $1)",
        [userId, friendId],
      );
      res.json({ success: true });
    } catch (error) {
      console.error("Friend delete error:", error);
      res.status(500).json({ error: "Failed to remove friend" });
    }
  });

  app.get("/api/social/activity/:userId", async (req, res) => {
    const userId = Number(req.params.userId);

    if (!Number.isInteger(userId)) {
      res.status(400).json({ error: "Invalid user id" });
      return;
    }

    try {
      const { rows } = await pool.query(
        `
          SELECT
            l.date::text AS date,
            u.name,
            u.id AS user_id,
            COUNT(*)::int AS completed_count
          FROM daily_logs l
          JOIN users u ON l.user_id = u.id
          JOIN friends f ON u.id = f.friend_id
          WHERE f.user_id = $1 AND l.completed = true
          GROUP BY l.date, u.id, u.name
          ORDER BY l.date DESC
        `,
        [userId],
      );

      res.json(rows);
    } catch (error) {
      console.error("Social activity error:", error);
      res.status(500).json({ error: "Failed to fetch social activity" });
    }
  });

  app.get("/api/social/day-status/:userId", async (req, res) => {
    const userId = Number(req.params.userId);

    if (!Number.isInteger(userId)) {
      res.status(400).json({ error: "Invalid user id" });
      return;
    }

    try {
      const statusesResult = await pool.query(
        `
          WITH network AS (
            SELECT $1::integer AS user_id
            UNION
            SELECT friend_id
            FROM friends
            WHERE user_id = $1::integer
          ),
          network_dates AS (
            SELECT DISTINCT l.date
            FROM daily_logs l
            WHERE l.user_id IN (SELECT user_id FROM network)
          ),
          habit_total AS (
            SELECT COUNT(*)::int AS total_habits
            FROM habits
          ),
          progress_by_user_day AS (
            SELECT
              n.user_id,
              d.date,
              COALESCE(SUM(l.completed::int), 0)::int AS completed_count
            FROM network n
            JOIN network_dates d ON true
            LEFT JOIN daily_logs l
              ON l.user_id = n.user_id
             AND l.date = d.date
            GROUP BY n.user_id, d.date
          )
          SELECT
            p.date::text AS date,
            COUNT(*)::int AS total_people,
            SUM(CASE WHEN p.completed_count >= h.total_habits THEN 1 ELSE 0 END)::int AS completed_people,
            SUM(CASE WHEN p.completed_count = 0 THEN 1 ELSE 0 END)::int AS missed_people
          FROM progress_by_user_day p
          CROSS JOIN habit_total h
          GROUP BY p.date
          ORDER BY p.date DESC
        `,
        [userId],
      );

      const statuses = statusesResult.rows as Array<{
        date: string;
        total_people: number;
        completed_people: number;
        missed_people: number;
      }>;

      const enriched = statuses.map((status) => ({
        ...status,
        completed_users: [] as Array<{ id: number; name: string }>,
        missed_users: [] as Array<{ id: number; name: string }>,
        everyone_completed: status.total_people > 0 && status.completed_people === status.total_people,
        anyone_missed: status.total_people > 0 && status.missed_people === status.total_people,
      }));

      const completedUsersResult = await pool.query(
        `
          WITH network AS (
            SELECT $1::integer AS user_id
            UNION
            SELECT friend_id
            FROM friends
            WHERE user_id = $1::integer
          ),
          network_dates AS (
            SELECT DISTINCT l.date
            FROM daily_logs l
            WHERE l.user_id IN (SELECT user_id FROM network)
          )
          SELECT
            d.date::text AS date,
            u.id AS user_id,
            u.name,
            COALESCE(SUM(l.completed::int), 0)::int AS completed_count
          FROM network n
          JOIN users u ON u.id = n.user_id
          JOIN network_dates d ON true
          LEFT JOIN daily_logs l
            ON l.user_id = n.user_id
           AND l.date = d.date
          GROUP BY d.date, u.id, u.name
          HAVING COALESCE(SUM(l.completed::int), 0) > 0
          ORDER BY d.date DESC, u.name ASC
        `,
        [userId],
      );

      const completedUsersByDate = completedUsersResult.rows.reduce<
        Record<string, Array<{ id: number; name: string }>>
      >((accumulator, row: any) => {
        if (!accumulator[row.date]) {
          accumulator[row.date] = [];
        }
        accumulator[row.date].push({ id: row.user_id, name: row.name });
        return accumulator;
      }, {});

      const missedUsersResult = await pool.query(
        `
          WITH network AS (
            SELECT $1::integer AS user_id
            UNION
            SELECT friend_id
            FROM friends
            WHERE user_id = $1::integer
          ),
          network_dates AS (
            SELECT DISTINCT l.date
            FROM daily_logs l
            WHERE l.user_id IN (SELECT user_id FROM network)
          )
          SELECT
            d.date::text AS date,
            u.id AS user_id,
            u.name,
            COALESCE(SUM(l.completed::int), 0)::int AS completed_count
          FROM network n
          JOIN users u ON u.id = n.user_id
          JOIN network_dates d ON true
          LEFT JOIN daily_logs l
            ON l.user_id = n.user_id
           AND l.date = d.date
          GROUP BY d.date, u.id, u.name
          HAVING COALESCE(SUM(l.completed::int), 0) = 0
          ORDER BY d.date DESC, u.name ASC
        `,
        [userId],
      );

      const missedUsersByDate = missedUsersResult.rows.reduce<Record<string, Array<{ id: number; name: string }>>>(
        (accumulator, row: any) => {
          if (!accumulator[row.date]) {
            accumulator[row.date] = [];
          }
          accumulator[row.date].push({ id: row.user_id, name: row.name });
          return accumulator;
        },
        {},
      );

      const withCompletedUsers = enriched.map((status) => ({
        ...status,
        completed_users: completedUsersByDate[status.date] ?? [],
        missed_users: missedUsersByDate[status.date] ?? [],
      }));

      res.json(withCompletedUsers);
    } catch (error) {
      console.error("Day status error:", error);
      res.status(500).json({ error: "Failed to fetch day status" });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  const parsedPort = Number.parseInt(process.env.PORT || "", 10);
  const PORT = Number.isFinite(parsedPort) ? parsedPort : 3000;
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error("Server startup error:", error);
  process.exit(1);
});
