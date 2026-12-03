const connection = require('../config/database');

class Model_Users {
    static async findByEmail(email) {
        return new Promise((resolve, reject) => {
            const sql = `
                SELECT u.*, r.code AS role_code, r.nama_tampilan AS role_nama, r.status_aktif AS role_aktif
                FROM users u
                LEFT JOIN roles r ON u.role_id = r.id
                WHERE u.email = ?
                LIMIT 1
            `;
            connection.query(sql, [email], (err, rows) => {
                if (err) return reject(err);
                resolve(rows[0] || null);
            });
        });
    }

    static async findActiveSessionUserById(userId) {
        return new Promise((resolve, reject) => {
            const sql = `
                SELECT u.id, u.nama, u.email, u.kontak, u.role_id, u.status,
                       r.code AS role_code, r.nama_tampilan AS role_nama, r.status_aktif AS role_aktif
                FROM users u
                LEFT JOIN roles r ON u.role_id = r.id
                WHERE u.id = ?
                LIMIT 1
            `;
            connection.query(sql, [userId], (err, rows) => {
                if (err) return reject(err);
                resolve(rows[0] || null);
            });
        });
    }

    static async findRoleByCode(code) {
        return new Promise((resolve, reject) => {
            connection.query(
                'SELECT * FROM roles WHERE code = ? AND status_aktif = 1 LIMIT 1',
                [code],
                (err, rows) => {
                    if (err) return reject(err);
                    resolve(rows[0] || null);
                }
            );
        });
    }

    static async createPendingUser(data) {
        return new Promise((resolve, reject) => {
            connection.query('INSERT INTO users SET ?', data, (err, result) => {
                if (err) return reject(err);
                resolve(result.insertId);
            });
        });
    }
}

module.exports = Model_Users;