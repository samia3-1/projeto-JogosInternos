const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const path = require('path');

const caminhoBanco = path.resolve(__dirname, '..', 'database.db');

async function verificarSeEAdm(idUsuario) {
    if (!idUsuario || Number.isNaN(Number(idUsuario))) return false;
    const db = await open({ filename: caminhoBanco, driver: sqlite3.Database });
    try {
        const linha = await db.get('SELECT id_usuario FROM adm WHERE id_usuario = ?', [Number(idUsuario)]);
        return Boolean(linha);
    } finally {
        await db.close();
    }
}

function exigirAdm(req, res, next) {
    if (req.cookies?.logado !== '1') {
        return res.status(401).json({ erro: 'Usuário não autenticado.' });
    }
    if (req.cookies?.perfil !== 'adm') {
        return res.status(403).json({ erro: 'Acesso negado: apenas ADM pode fazer isso.' });
    }
    return next();
}

module.exports = { verificarSeEAdm, exigirAdm };