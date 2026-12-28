CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,            -- the workspace code, e.g. SLAB-7K3FQ-9XM2D
  name TEXT NOT NULL DEFAULT '',
  payload_json TEXT NOT NULL,     -- projects, stock and stock ledger as JSON
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
