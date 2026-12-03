const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const Model_Users = require('../model/Model_Users');

function redirectByRole(roleCode) {
    if (roleCode === 'fo') return '/transaksi_fee_rujukan';
    if (roleCode === 'sdi') return '/periode';
    if (roleCode === 'it') return '/transaksi_fee_rujukan';
    return '/login';
}

router.get('/register', (req, res) => {
    res.render('auth/register', {
        error: req.flash('error'),
        success: req.flash('success')
    });
});

router.post('/register', async (req, res) => {
    try {
        const nama = (req.body.nama || '').trim();
        const email = (req.body.email || '').trim().toLowerCase();
        const kontak = (req.body.kontak || '').trim();
        const password = req.body.password || '';
        const requestedRoleCode = (req.body.requested_role || '').trim().toLowerCase();

        if (!nama || !email || !password || !['fo', 'sdi'].includes(requestedRoleCode)) {
            req.flash('error', 'Nama, email, password, dan pilihan role (FO/SDI) wajib diisi.');
            return res.redirect('/register');
        }

        if (password.length < 8) {
            req.flash('error', 'Password minimal 8 karakter.');
            return res.redirect('/register');
        }

        const existing = await Model_Users.findByEmail(email);
        if (existing) {
            req.flash('error', 'Email sudah terdaftar.');
            return res.redirect('/register');
        }

        const roleRow = await Model_Users.findRoleByCode(requestedRoleCode);
        if (!roleRow) {
            req.flash('error', 'Role yang dipilih tidak tersedia.');
            return res.redirect('/register');
        }

        const passwordHash = await bcrypt.hash(password, 10);

        await Model_Users.createPendingUser({
            nama,
            email,
            kontak: kontak || null,
            password_hash: passwordHash,
            role_id: null,
            requested_role_id: roleRow.id,
            status: 'pending'
        });

        req.flash('success', 'Pendaftaran berhasil dan sedang menunggu persetujuan IT.');
        return res.redirect('/login');
    } catch (err) {
        console.error('Error register:', err);
        req.flash('error', 'Gagal memproses pendaftaran.');
        return res.redirect('/register');
    }
});

router.get('/login', (req, res) => {
    res.render('auth/login', {
        error: req.flash('error'),
        success: req.flash('success')
    });
});

router.post('/login', async (req, res) => {
    try {
        const email = (req.body.email || '').trim().toLowerCase();
        const password = req.body.password || '';

        if (!email || !password) {
            req.flash('error', 'Email dan password wajib diisi.');
            return res.redirect('/login');
        }

        const user = await Model_Users.findByEmail(email);
        if (!user) {
            req.flash('error', 'Email atau password salah.');
            return res.redirect('/login');
        }

        const passwordMatch = await bcrypt.compare(password, user.password_hash);
        if (!passwordMatch) {
            req.flash('error', 'Email atau password salah.');
            return res.redirect('/login');
        }

        if (user.status !== 'active') {
            req.flash('error', `Akun berstatus "${user.status}" dan belum dapat login.`);
            return res.redirect('/login');
        }

        if (!user.role_id || Number(user.role_aktif) !== 1 || !user.role_code) {
            req.flash('error', 'Role akun belum ditetapkan atau tidak aktif.');
            return res.redirect('/login');
        }

        req.session.userId = user.id;
        req.flash('success', `Selamat datang, ${user.nama}.`);
        return res.redirect(redirectByRole(user.role_code));
    } catch (err) {
        console.error('Error login:', err);
        req.flash('error', 'Terjadi kesalahan saat login.');
        return res.redirect('/login');
    }
});

router.post('/logout', (req, res) => {
    req.session.destroy(() => {
        res.redirect('/login');
    });
});

module.exports = router;