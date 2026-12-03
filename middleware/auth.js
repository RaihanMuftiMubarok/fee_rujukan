const Model_Users = require('../model/Model_Users');

async function requireActiveUser(req, res, next) {
    try {
        if (!req.session || !req.session.userId) {
            req.flash('error', 'Silakan login terlebih dahulu.');
            return res.redirect('/login');
        }

        const user = await Model_Users.findActiveSessionUserById(req.session.userId);
        if (!user || user.status !== 'active' || !user.role_id || Number(user.role_aktif) !== 1) {
            req.session.destroy(() => {});
            return res.status(403).send('Akses ditolak: akun tidak aktif atau role belum valid.');
        }

        req.currentUser = user;
        res.locals.user = {
            id: user.id,
            nama: user.nama,
            email: user.email,
            role: user.role_code,
            roleNama: user.role_nama,
            foto: 'default.jpg'
        };
        next();
    } catch (err) {
        next(err);
    }
}

function requireRole(...allowedCodes) {
    return (req, res, next) => {
        if (!req.currentUser || !allowedCodes.includes(req.currentUser.role_code)) {
            return res.status(403).send('Akses ditolak: role Anda tidak diizinkan membuka halaman ini.');
        }
        next();
    };
}

module.exports = {
    requireActiveUser,
    requireRole
};