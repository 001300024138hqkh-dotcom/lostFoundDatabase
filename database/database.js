const Database = require("better-sqlite3");
const path = require("path");

// Determine where the database file should be stored
const dbPath = path.join(__dirname, "lostfound.db");

// Connect to the database
const db = new Database(dbPath);

// Enable foreign key constraints
db.pragma("foreign_keys = ON");



//Create database

db.exec(`
    CREATE TABLE IF NOT EXISTS items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        location TEXT NOT NULL,
        deadline TEXT NOT NULL,
        tag TEXT NOT NULL,
        image TEXT
    );
`);

module.exports = db;