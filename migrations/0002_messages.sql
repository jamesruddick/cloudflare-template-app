-- Migration number: 0002 	 2026-12-09T00:00:00.000Z

-- Guestbook demo. POST /api/messages prunes it to the newest rows, so it stays small.
CREATE TABLE messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
