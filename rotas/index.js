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
const PORTA = process.env.PORT || 3000;
const caminhoBanco = path.resolve(__dirname, '..', 'database.db');

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static(path.resolve(__dirname, '..', 'public')));

async function abrirDb() {
    return open({ filename: caminhoBanco, driver: sqlite3.Database });
}

async function garantirColunasEquipe(db) {
    const cols = await db.all('PRAGMA table_info(equipe)');
    const temLimite = cols.some((c) => c.name === 'limite_max');
    if (!temLimite) {
        await db.exec('ALTER TABLE equipe ADD COLUMN limite_max INTEGER DEFAULT 12');
    }
    const temTurma = cols.some((c) => c.name === 'id_turma');
    if (!temTurma) {
        await db.exec('ALTER TABLE equipe ADD COLUMN id_turma INTEGER');
    }
    const temModalidade = cols.some((c) => c.name === 'modalidade');
    if (!temModalidade) {
        await db.exec('ALTER TABLE equipe ADD COLUMN modalidade TEXT');
    }
}

app.post('/usuarios', async (req, res) => {
    const nome = String(req.body.nome || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const senha = String(req.body.senha || '').trim();

    if (!nome) {
        return res.status(400).json({ erro: 'O nome é obrigatório.' });
    }
    if (!email || !email.includes('@')) {
        return res.status(400).json({ erro: 'Informe um e-mail válido.' });
    }
    if (senha.length < 4) {
        return res.status(400).json({ erro: 'A senha deve ter pelo menos 4 caracteres.' });
    }

    const db = await abrirDb();
    try {
        const existente = await db.get('SELECT id FROM usuario WHERE LOWER(email) = LOWER(?)', [email]);
        if (existente) {
            return res.status(409).json({ erro: 'Já existe um usuário cadastrado com esse e-mail.' });
        }

        const resultado = await db.run(
            'INSERT INTO usuario (nome, email, senha) VALUES (?, ?, ?)',
            [nome, email, senha]
        );

        return res.status(201).json({
            mensagem: 'Usuário cadastrado com sucesso.',
            usuario: {
                id: resultado.lastID,
                nome,
                email
            }
        });
    } catch (erro) {
        console.error(erro);
        return res.status(500).json({ erro: 'Erro interno ao cadastrar usuário.' });
    } finally {
        await db.close();
    }
});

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
        res.cookie('id_usuario', String(usuario.id), { path: '/' });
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
    res.clearCookie('id_usuario', { path: '/' });
    res.clearCookie('email', { path: '/' });
    res.clearCookie('perfil', { path: '/' });
    res.status(200).json({ mensagem: 'Logout realizado.' });
});

app.use((req, res, next) => {
    if (req.path.startsWith('/inscricoes')) {
        return next();
    }

    const rotasProtegidasAdm = ['/modalidades', '/equipes', '/atletas', '/partidas', '/treinadores'];
    const bateRota = rotasProtegidasAdm.some((prefixo) => req.path.startsWith(prefixo))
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

app.get('/equipes/detalhes', async (req, res) => {
    const db = await abrirDb();
    try {
        await garantirColunasEquipe(db);

        const equipes = await db.all(`
            SELECT
                e.id,
                e.nome,
                e.modalidade,
                e.id_treinador,
                e.id_turma,
                COALESCE(e.limite_max, 12) AS limite_max
            FROM equipe e
            ORDER BY e.id ASC
        `);
        const inscricoes = await db.all(`
            SELECT
                i.id AS id_inscricao,
                i.id_equipe,
                i.id_atleta,
                i.esporte,
                i.turno,
                COALESCE(u.nome, 'Atleta #' || i.id_atleta) AS nome_atleta
            FROM inscricao i
            LEFT JOIN usuario u ON u.id = i.id_atleta
            ORDER BY i.id ASC
        `);

        const membrosPorEquipe = new Map();
        for (const ins of inscricoes) {
            const idEq = Number(ins.id_equipe);
            if (!membrosPorEquipe.has(idEq)) {
                membrosPorEquipe.set(idEq, []);
            }
            membrosPorEquipe.get(idEq).push({
                id_inscricao: ins.id_inscricao,
                id_atleta: ins.id_atleta,
                nome: ins.nome_atleta,
                esporte: ins.esporte,
                turno: ins.turno || 'Manha'
            });
        }

        const resultado = equipes.map((eq) => {
            const membros = membrosPorEquipe.get(Number(eq.id)) || [];
            const limiteMax = Number(eq.limite_max || 12);
            return {
                ...eq,
                limite_max: limiteMax,
                ocupadas: membros.length,
                membros
            };
        });

        res.status(200).json(resultado);
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao buscar detalhes das equipes.' });
    } finally {
        await db.close();
    }
});

app.get('/equipes', async (req, res) => {
    const db = await abrirDb();
    try {
        await garantirColunasEquipe(db);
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
        await garantirColunasEquipe(db);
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
    const { nome, modalidade, id_treinador, id_turma, limite_max } = req.body;
    if (!nome || !id_treinador) {
        return res.status(400).json({ erro: 'Informe nome e ID do treinador.' });
    }
    const db = await abrirDb();
    try {
        await garantirColunasEquipe(db);
        const limiteNum = Number(limite_max) > 0 ? Number(limite_max) : 12;
        const turmaNum = id_turma !== undefined && id_turma !== null && String(id_turma).trim() !== ''
            ? Number(id_turma)
            : null;
        const modalidadeLimpa = modalidade && String(modalidade).trim() !== ''
            ? String(modalidade).trim()
            : null;

        await db.run(
            'INSERT INTO equipe (nome, modalidade, id_treinador, id_turma, limite_max) VALUES (?, ?, ?, ?, ?)',
            [String(nome).trim(), modalidadeLimpa, Number(id_treinador), turmaNum, limiteNum]
        );

        res.status(201).json({ mensagem: 'Equipe cadastrada com sucesso.' });
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao cadastrar equipe.' });
    } finally {
        await db.close();
    }
});

app.put('/equipes/:id', async (req, res) => {
    const { nome, modalidade, id_treinador, id_turma, limite_max } = req.body;
    if (!nome || !id_treinador) {
        return res.status(400).json({ erro: 'Informe nome e ID do treinador.' });
    }

    const db = await abrirDb();
    try {
        await garantirColunasEquipe(db);
        const limiteNum = Number(limite_max) > 0 ? Number(limite_max) : 12;
        const turmaNum = id_turma !== undefined && id_turma !== null && String(id_turma).trim() !== ''
            ? Number(id_turma)
            : null;
        const modalidadeLimpa = modalidade && String(modalidade).trim() !== ''
            ? String(modalidade).trim()
            : null;

        await db.run(
            'UPDATE equipe SET nome = ?, modalidade = ?, id_treinador = ?, id_turma = ?, limite_max = ? WHERE id = ?',
            [String(nome).trim(), modalidadeLimpa, Number(id_treinador), turmaNum, limiteNum, Number(req.params.id)]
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

app.get('/treinadores', async (req, res) => {
    const db = await abrirDb();
    try {
        const linhas = await db.all(`
            SELECT t.id_usuario, u.nome, u.email
            FROM treinador t
            LEFT JOIN usuario u ON u.id = t.id_usuario
            ORDER BY t.id_usuario ASC
        `);
        res.status(200).json(linhas);
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao buscar treinadores.' });
    } finally {
        await db.close();
    }
});

app.post('/treinadores', async (req, res) => {
    const idUsuario = Number(req.body.id_usuario);
    if (!idUsuario || Number.isNaN(idUsuario) || idUsuario <= 0) {
        return res.status(400).json({ erro: 'Informe um ID de usuário válido.' });
    }

    const db = await abrirDb();
    try {
        const usuario = await db.get('SELECT id, nome FROM usuario WHERE id = ?', [idUsuario]);
        if (!usuario) {
            return res.status(404).json({ erro: 'Usuário não encontrado.' });
        }

        await db.run('INSERT OR IGNORE INTO treinador (id_usuario) VALUES (?)', [idUsuario]);
        res.status(201).json({
            mensagem: `${usuario.nome} (ID #${idUsuario}) agora é treinador.`
        });
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao promover usuário a treinador.' });
    } finally {
        await db.close();
    }
});

app.delete('/treinadores/:id_usuario', async (req, res) => {
    const idUsuario = Number(req.params.id_usuario);
    if (!idUsuario || Number.isNaN(idUsuario) || idUsuario <= 0) {
        return res.status(400).json({ erro: 'ID de usuário inválido.' });
    }

    const db = await abrirDb();
    try {
        const treinador = await db.get('SELECT id_usuario FROM treinador WHERE id_usuario = ?', [idUsuario]);
        if (!treinador) {
            return res.status(404).json({ erro: 'Treinador não encontrado.' });
        }

        const equipeVinculada = await db.get(
            'SELECT id, nome FROM equipe WHERE id_treinador = ? LIMIT 1',
            [idUsuario]
        );
        if (equipeVinculada) {
            return res.status(400).json({
                erro: `Não é possível remover: este treinador ainda está vinculado à equipe "${equipeVinculada.nome}" (#${equipeVinculada.id}). Altere o treinador da equipe primeiro.`
            });
        }

        await db.run('DELETE FROM treinador WHERE id_usuario = ?', [idUsuario]);
        res.status(200).json({ mensagem: `Cargo de treinador removido do usuário #${idUsuario}.` });
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao remover treinador.' });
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

app.listen(PORTA, '0.0.0.0', () => {
    console.log(`Servidor rodando em http://0.0.0.0:${PORTA} (localhost:${PORTA})`);
});

module.exports = app;