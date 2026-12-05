const connection = require('../config/database');

const referenceColumns = {
    perujuk: ['id_perujuk'],
    petugas: ['id_petugas_penerima', 'id_petugas_pencair'],
    ruang: ['id_ruang'],
    dx: ['id_dx']
};

function hasTransactionReference(master, id) {
    const columns = referenceColumns[master];

    if (!columns) {
        return Promise.reject(new Error('Jenis data master tidak valid.'));
    }

    const conditions = columns
        .map(column => `\`${column}\` = ?`)
        .join(' OR ');

    return new Promise((resolve, reject) => {
        connection.query(
            `SELECT 1
             FROM transaksi_fee_rujukan
             WHERE ${conditions}
             LIMIT 1`,
            columns.map(() => id),
            (error, rows) => {
                if (error) {
                    return reject(error);
                }

                resolve(rows.length > 0);
            }
        );
    });
}

module.exports = hasTransactionReference;
