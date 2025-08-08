const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'bot.db');
const db = new sqlite3.Database(dbPath);

function initDatabase() {
    // Tabla para almacenar tickets
    db.run(`CREATE TABLE IF NOT EXISTS tickets (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        channel_id TEXT NOT NULL,
        category TEXT NOT NULL,
        status TEXT DEFAULT 'open',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        last_activity DATETIME DEFAULT CURRENT_TIMESTAMP,
        closed_at DATETIME NULL
    )`);

    // Tabla para almacenar datos de INE
    db.run(`CREATE TABLE IF NOT EXISTS ine_data (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id TEXT NOT NULL,
        name TEXT NOT NULL,
        curp TEXT,
        clave_elector TEXT,
        vigencia TEXT,
        estado TEXT,
        municipio TEXT,
        created_by TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    console.log('✅ Base de datos inicializada correctamente');
}

function getDatabase() {
    return db;
}

// Funciones para tickets
function createTicket(ticketData) {
    return new Promise((resolve, reject) => {
        const { id, user_id, channel_id, category } = ticketData;
        db.run(
            `INSERT INTO tickets (id, user_id, channel_id, category) VALUES (?, ?, ?, ?)`,
            [id, user_id, channel_id, category],
            function(err) {
                if (err) reject(err);
                else resolve(this.lastID);
            }
        );
    });
}

function updateTicketActivity(ticketId) {
    return new Promise((resolve, reject) => {
        db.run(
            `UPDATE tickets SET last_activity = CURRENT_TIMESTAMP WHERE id = ?`,
            [ticketId],
            function(err) {
                if (err) reject(err);
                else resolve(this.changes);
            }
        );
    });
}

function closeTicket(ticketId) {
    return new Promise((resolve, reject) => {
        db.run(
            `UPDATE tickets SET status = 'closed', closed_at = CURRENT_TIMESTAMP WHERE id = ?`,
            [ticketId],
            function(err) {
                if (err) reject(err);
                else resolve(this.changes);
            }
        );
    });
}

function getInactiveTickets(timeLimit) {
    return new Promise((resolve, reject) => {
        db.all(
            `SELECT * FROM tickets WHERE status = 'open' AND last_activity < datetime('now', '-${timeLimit} hours')`,
            [],
            function(err, rows) {
                if (err) reject(err);
                else resolve(rows);
            }
        );
    });
}

// Funciones para INE
function createINE(ineData) {
    return new Promise((resolve, reject) => {
        const { user_id, name, curp, clave_elector, vigencia, estado, municipio, created_by } = ineData;
        db.run(
            `INSERT INTO ine_data (user_id, name, curp, clave_elector, vigencia, estado, municipio, created_by) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [user_id, name, curp, clave_elector, vigencia, estado, municipio, created_by],
            function(err) {
                if (err) reject(err);
                else resolve(this.lastID);
            }
        );
    });
}

function getINEByUserId(userId) {
    return new Promise((resolve, reject) => {
        db.get(
            `SELECT * FROM ine_data WHERE user_id = ? ORDER BY created_at DESC LIMIT 1`,
            [userId],
            function(err, row) {
                if (err) reject(err);
                else resolve(row);
            }
        );
    });
}

function deleteINE(userId) {
    return new Promise((resolve, reject) => {
        db.run(
            `DELETE FROM ine_data WHERE user_id = ?`,
            [userId],
            function(err) {
                if (err) reject(err);
                else resolve(this.changes);
            }
        );
    });
}

module.exports = {
    initDatabase,
    getDatabase,
    createTicket,
    updateTicketActivity,
    closeTicket,
    getInactiveTickets,
    createINE,
    getINEByUserId,
    deleteINE
};
