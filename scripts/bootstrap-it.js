const readline = require('readline');
const bcrypt = require('bcrypt');
const connection = require('../config/database');

const queryAsync = (sql, params = []) => {
    return new Promise((resolve, reject) => {
        connection.query(sql, params, (err, rows) => {
            if (err) return reject(err);
            resolve(rows);
        });
    });
};

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const ask = (question) => new Promise((resolve) => rl.question(question, resolve));

async function runBootstrap() {
    try {
        // 1. Pastikan role 'it' ada dan aktif
        const roles = await queryAsync(
            "SELECT id FROM roles WHERE code = 'it' AND status_aktif = 1 LIMIT 1"
        );
        if (roles.length === 0) {
            console.error("Gagal: Role 'it' tidak ditemukan atau tidak aktif di tabel roles.");
            process.exit(1);
        }
        const itRoleId = roles[0].id;

        // 2. Cek apakah sudah ada akun IT aktif
        const existingIt = await queryAsync(
            "SELECT id, email FROM users WHERE role_id = ? AND status = 'active' LIMIT 1",
            [itRoleId]
        );
        if (existingIt.length > 0) {
            console.log(`Proses dihentikan: Akun IT aktif sudah ada (${existingIt[0].email}). Silakan kelola manual di database.`);
            process.exit(0);
        }

        // 3. Minta input data IT lewat terminal (tidak disimpan di source code)
        console.log('=== Pembuatan Akun IT Pertama ===');
        const nama = (await ask('Nama lengkap : ')).trim();
        const email = (await ask('Email        : ')).trim().toLowerCase();
        const kontak = (await ask('Kontak (opsional): ')).trim();
        const password = await ask('Password awal (min. 8 karakter): ');

        if (!nama || !email || password.length < 8) {
            console.error('Gagal: Nama, email wajib diisi, dan password minimal 8 karakter.');
            process.exit(1);
        }

        // 4. Cek duplikasi email
        const dupEmail = await queryAsync('SELECT id FROM users WHERE email = ? LIMIT 1', [email]);
        if (dupEmail.length > 0) {
            console.error('Gagal: Email sudah terdaftar di tabel users.');
            process.exit(1);
        }

        // 5. Hash password & simpan sebagai akun IT aktif
        const passwordHash = await bcrypt.hash(password, 10);

        await queryAsync(
            `INSERT INTO users (nama, email, kontak, password_hash, role_id, requested_role_id, status)
             VALUES (?, ?, ?, ?, ?, ?, 'active')`,
            [nama, email, kontak || null, passwordHash, itRoleId, itRoleId]
        );

        console.log('Berhasil! Akun IT pertama telah dibuat dengan status active.');
    } catch (err) {
        console.error('Terjadi kesalahan:', err.message);
    } finally {
        rl.close();
        connection.end();
    }
}

runBootstrap();