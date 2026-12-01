const express = require('express');
const cookieParser = require('cookie-parser');
const path = require('path');
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');

const { verificarSeEAdm, exigirAdm } = require('../middlewares/permissao');
const inscricaoRotas = require('./inscricaoRotas');
const partidaRotas = require('./partidaRotas');
const relatorioRotas = require('./relatorioRotas');

const app = express();
const PORTA = 3000;
const caminhoBanco = path.resolve(__dirname, '..', 'database.db');

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static(path.resolve(__dirname, '..', 'public')));

async function abrirDb() {
    return open({ filename: caminhoBanco, driver: sqlite3.Database });
}

app.post('/login', async (req, res) => {
    const email = String(req.body.email || '').trim();
    const senha = String(req.body.senha || '').trim();

    if (!email || !senha) {
        return res.status(400).json({ erro: 'Informe e-mail e senha.' });
    }

    const db = await abrirDb();
    try {
        const usuario = await db.get(
            'SELECT id, nome, email FROM usuario WHERE LOWER(email) = LOWER(?) AND senha = ?',
            [email, senha]
        );
        if (!usuario) {
            return res.status(401).json({ erro: 'E-mail ou senha inválidos.' });
        }

        const ehAdm = await verificarSeEAdm(usuario.id);
        const perfil = ehAdm ? 'adm' : 'usuario';

        res.cookie('logado', '1', { path: '/' });
        res.cookie('email', usuario.email, { path: '/' });
        res.cookie('perfil', perfil, { path: '/' });

        return res.status(200).json({
            mensagem: 'Login realizado com sucesso.',
            usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email, perfil }
        });
    } catch (erro) {
        console.error(erro);
        return res.status(500).json({ erro: 'Erro interno no login.' });
    } finally {
        await db.close();
    }
});

app.post('/logout', (req, res) => {
    res.clearCookie('logado', { path: '/' });
    res.clearCookie('email', { path: '/' });
    res.clearCookie('perfil', { path: '/' });
    res.status(200).json({ mensagem: 'Logout realizado.' });
});

app.use((req, res, next) => {
    const rotasProtegidas = ['/modalidades', '/equipes', '/atletas', '/partidas', '/inscricoes'];
    const bateRota = rotasProtegidas.some((prefixo) => req.path.startsWith(prefixo))
        || req.path.startsWith('/excluirEquipe')
        || req.path.startsWith('/excluirAtleta')
        || req.path.startsWith('/excluirPartida');

    if (bateRota && ['POST', 'PUT', 'DELETE'].includes(req.method)) {
        return exigirAdm(req, res, next);
    }
    return next();
});

app.get('/modalidades', async (req, res) => {
    const db = await abrirDb();
    try {
        const linhas = await db.all('SELECT * FROM modalidade ORDER BY id ASC');
        res.status(200).json(linhas);
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao buscar modalidades.' });
    } finally {
        await db.close();
    }
});

app.get('/modalidades/:id', async (req, res) => {
    const db = await abrirDb();
    try {
        const linha = await db.get('SELECT * FROM modalidade WHERE id = ?', [Number(req.params.id)]);
        if (!linha) return res.status(404).json({ erro: 'Modalidade não encontrada.' });
        res.status(200).json(linha);
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao buscar modalidade.' });
    } finally {
        await db.close();
    }
});

app.post('/modalidades', async (req, res) => {
    const { nome, local, gen, tipo, min, max } = req.body;
    if (!nome || !local || !gen || !tipo || !min || !max) {
        return res.status(400).json({ erro: 'Preencha todos os campos da modalidade.' });
    }
    const db = await abrirDb();
    try {
        await db.run(
            'INSERT INTO modalidade (nome, local, gen, tipo, min, max) VALUES (?, ?, ?, ?, ?, ?)',
            [String(nome).trim(), String(local).trim(), gen, tipo, Number(min), Number(max)]
        );
        res.status(201).json({ mensagem: 'Modalidade cadastrada com sucesso.' });
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao cadastrar modalidade.' });
    } finally {
        await db.close();
    }
});

app.put('/modalidades/:id', async (req, res) => {
    const { nome, local, gen, tipo, min, max } = req.body;
    const db = await abrirDb();
    try {
        await db.run(
            'UPDATE modalidade SET nome = ?, local = ?, gen = ?, tipo = ?, min = ?, max = ? WHERE id = ?',
            [String(nome).trim(), String(local).trim(), gen, tipo, Number(min), Number(max), Number(req.params.id)]
        );
        res.status(200).json({ mensagem: 'Modalidade atualizada com sucesso.' });
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao atualizar modalidade.' });
    } finally {
        await db.close();
    }
});

app.delete('/modalidades/:id', async (req, res) => {
    const db = await abrirDb();
    try {
        await db.run('DELETE FROM modalidade WHERE id = ?', [Number(req.params.id)]);
        res.status(200).json({ mensagem: 'Modalidade removida com sucesso.' });
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao remover modalidade.' });
    } finally {
        await db.close();
    }
});

app.get('/equipes', async (req, res) => {
    const db = await abrirDb();
    try {
        const linhas = await db.all('SELECT * FROM equipe ORDER BY id ASC');
        res.status(200).json(linhas);
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao buscar equipes.' });
    } finally {
        await db.close();
    }
});

app.get('/equipes/:id', async (req, res) => {
    const db = await abrirDb();
    try {
        const linha = await db.get('SELECT * FROM equipe WHERE id = ?', [Number(req.params.id)]);
        if (!linha) return res.status(404).json({ erro: 'Equipe não encontrada.' });
        res.status(200).json(linha);
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao buscar equipe.' });
    } finally {
        await db.close();
    }
});

app.post('/equipes', async (req, res) => {
    const { nome, id_treinador } = req.body;
    if (!nome || !id_treinador) {
        return res.status(400).json({ erro: 'Informe nome e ID do treinador.' });
    }
    const db = await abrirDb();
    try {
        await db.run('INSERT INTO equipe (nome, id_treinador) VALUES (?, ?)', [String(nome).trim(), Number(id_treinador)]);
        res.status(201).json({ mensagem: 'Equipe cadastrada com sucesso.' });
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao cadastrar equipe.' });
    } finally {
        await db.close();
    }
});

app.put('/equipes/:id', async (req, res) => {
    const { nome, id_treinador } = req.body;
    const db = await abrirDb();
    try {
        await db.run(
            'UPDATE equipe SET nome = ?, id_treinador = ? WHERE id = ?',
            [String(nome).trim(), Number(id_treinador), Number(req.params.id)]
        );
        res.status(200).json({ mensagem: 'Equipe atualizada com sucesso.' });
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao atualizar equipe.' });
    } finally {
        await db.close();
    }
});

app.delete('/excluirEquipe/:id', async (req, res) => {
    const db = await abrirDb();
    try {
        await db.run('DELETE FROM equipe WHERE id = ?', [Number(req.params.id)]);
        res.status(200).json({ mensagem: 'Equipe removida com sucesso.' });
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao remover equipe.' });
    } finally {
        await db.close();
    }
});

app.get('/atletas', async (req, res) => {
    const db = await abrirDb();
    try {
        const linhas = await db.all(`
            SELECT a.id_usuario, u.nome
            FROM atleta a
            LEFT JOIN usuario u ON u.id = a.id_usuario
            ORDER BY a.id_usuario ASC
        `);
        res.status(200).json(linhas);
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao buscar atletas.' });
    } finally {
        await db.close();
    }
});

app.post('/atletas', async (req, res) => {
    const idUsuario = Number(req.body.id_usuario);
    if (!idUsuario || idUsuario <= 0) {
        return res.status(400).json({ erro: 'Informe um ID de usuário válido.' });
    }
    const db = await abrirDb();
    try {
        const usuario = await db.get('SELECT id FROM usuario WHERE id = ?', [idUsuario]);
        if (!usuario) return res.status(404).json({ erro: 'Usuário não encontrado.' });
        await db.run('INSERT OR IGNORE INTO atleta (id_usuario) VALUES (?)', [idUsuario]);
        res.status(201).json({ mensagem: 'Atleta cadastrado com sucesso.' });
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao cadastrar atleta.' });
    } finally {
        await db.close();
    }
});

app.delete('/excluirAtleta/:id', async (req, res) => {
    const db = await abrirDb();
    try {
        await db.run('DELETE FROM atleta WHERE id_usuario = ?', [Number(req.params.id)]);
        res.status(200).json({ mensagem: 'Atleta removido com sucesso.' });
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao remover atleta.' });
    } finally {
        await db.close();
    }
});

app.use('/inscricoes', inscricaoRotas);
app.use('/partidas', partidaRotas);
app.delete('/excluirPartida/:id', async (req, res) => {
    const db = await abrirDb();
    try {
        await db.run('DELETE FROM partida WHERE id = ?', [Number(req.params.id)]);
        res.status(200).json({ mensagem: 'Partida removida com sucesso.' });
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao remover partida.' });
    } finally {
        await db.close();
    }
});
app.use('/relatorios', relatorioRotas);

app.listen(PORTA, () => {
    console.log(`Servidor rodando em http://localhost:${PORTA}`);
});

module.exports = app;