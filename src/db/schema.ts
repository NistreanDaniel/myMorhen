export const REMINDERS_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS reminders (
  utility_id TEXT PRIMARY KEY NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 0,
  day_of_month INTEGER NOT NULL CHECK (day_of_month BETWEEN 1 AND 28),
  hour INTEGER NOT NULL CHECK (hour BETWEEN 0 AND 23),
  minute INTEGER NOT NULL DEFAULT 0,
  notification_id TEXT,
  FOREIGN KEY (utility_id) REFERENCES utilities (id) ON DELETE CASCADE
);
`;

/**
 * v4 utilities: user-defined name/unit, `kind` for icon/colour/semantics.
 * System kinds are unique per location (partial index); `custom` is unlimited.
 */
export const UTILITIES_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS utilities (
  id TEXT PRIMARY KEY NOT NULL,
  location_id TEXT NOT NULL,
  name TEXT NOT NULL,
  unit TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('water_cold', 'water_hot', 'gas', 'electricity', 'custom')),
  created_at TEXT NOT NULL,
  FOREIGN KEY (location_id) REFERENCES locations (id) ON DELETE CASCADE
);
`;

export const UTILITIES_INDEXES_SQL = `
CREATE INDEX IF NOT EXISTS idx_utilities_location_id ON utilities (location_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_utilities_location_system_kind
  ON utilities (location_id, kind)
  WHERE kind != 'custom';
`;

export const SCHEMA_SQL = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS locations (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  city TEXT,
  latitude REAL,
  longitude REAL,
  created_at TEXT NOT NULL
);

${UTILITIES_TABLE_SQL}

CREATE TABLE IF NOT EXISTS readings (
  id TEXT PRIMARY KEY NOT NULL,
  utility_id TEXT NOT NULL,
  value REAL NOT NULL,
  reading_date TEXT NOT NULL,
  price_at_reading REAL NOT NULL,
  note TEXT,
  photo_path TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY (utility_id) REFERENCES utilities (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS price_history (
  id TEXT PRIMARY KEY NOT NULL,
  utility_id TEXT NOT NULL,
  price REAL NOT NULL,
  effective_from TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (utility_id) REFERENCES utilities (id) ON DELETE CASCADE
);

${REMINDERS_TABLE_SQL}

${UTILITIES_INDEXES_SQL}
CREATE INDEX IF NOT EXISTS idx_readings_utility_date ON readings (utility_id, reading_date, created_at);
CREATE INDEX IF NOT EXISTS idx_price_history_utility_effective ON price_history (utility_id, effective_from);
`;

export const DATABASE_VERSION = 6;
