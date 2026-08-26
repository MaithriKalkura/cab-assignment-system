const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, '../cab.db');
const db = new sqlite3.Database(dbPath);

// Promisify database functions
const run = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function(err) {
      if (err) reject(err);
      else resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
};

const get = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
};

const all = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
};

async function initDb() {
  try {
    // Create drivers table
    await run(`
      CREATE TABLE IF NOT EXISTS drivers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        distance REAL NOT NULL CHECK (distance >= 0),
        available BOOLEAN NOT NULL DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create rides table
    await run(`
      CREATE TABLE IF NOT EXISTS rides (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        passenger_name TEXT NOT NULL,
        driver_id INTEGER NOT NULL,
        driver_name TEXT NOT NULL,
        driver_distance REAL NOT NULL,
        assigned_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (driver_id) REFERENCES drivers(id)
      )
    `);

    // Seed initial drivers if table is empty
    const count = await get('SELECT COUNT(*) as count FROM drivers');
    if (count.count === 0) {
      await run('INSERT INTO drivers (name, distance) VALUES (?, ?)', ['Driver X', 2]);
      await run('INSERT INTO drivers (name, distance) VALUES (?, ?)', ['Driver Y', 5]);
      await run('INSERT INTO drivers (name, distance) VALUES (?, ?)', ['Driver Z', 8]);
    }

    console.log('✓ Database initialized');
  } catch (err) {
    console.error('Database initialization error:', err);
    throw err;
  }
}

module.exports = { db, initDb, run, get, all };
