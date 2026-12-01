const express = require('express');
const router = express.Router();
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const path = require('path');

const InscricaoDAO = require('../dao/InscricaoDAO');
const Inscricao = require('../modelo/inscricaoClass.js');
const { exigirAdm } = require('../middlewares/permissao');

const inscricaoDAO = new InscricaoDAO();
const caminhoBanco = path.resolve(__dirname, '..', 'database.db');
const LIMITE_MODALIDADES_ATLETA = Number(process.env.LIMITE_MODALIDADES_ATLETA || 3);

async function abrirDb() {
    return open({
        filename: caminhoBanco,
        driver: sqlite3.Database
    });
}

async function buscarMapaTurnos() {
    const db = await abrirDb();
    try {
        const linhas = await db.all('SELECT id, turno FROM inscricao');
        const mapa = new Map();
        for (const linha of linhas) {
            mapa.set(Number(linha.id), linha.turno || 'Manha');
        }
        return mapa;
    } finally {
        await db.close();
    }
}

async function buscarTurnoPorId(id) {
    const db = await abrirDb();
    try {
        const linha = await db.get('SELECT turno FROM inscricao WHERE id = ?', [Number(id)]);
        return (linha && linha.turno) ? linha.turno : 'Manha';
    } finally {
        await db.close();
    }
}

async function salvarTurnoNoBanco(id, turno) {
    const turnoLimpo = String(turno || 'Manha').trim();
    const db = await abrirDb();
    try {
        await db.run('UPDATE inscricao SET turno = ? WHERE id = ?', [turnoLimpo, Number(id)]);
    } finally {
        await db.close();
    }
}

async function verificarLimiteAtleta(idAtleta, ignorarInscricaoId = null) {
    const db = await abrirDb();
    try {
        let sql = `
            SELECT COUNT(DISTINCT LOWER(TRIM(esporte))) AS total
            FROM inscricao
            WHERE id_atleta = ?
        `;
        const params = [Number(idAtleta)];

        if (ignorarInscricaoId) {
            sql += ' AND id != ?';
            params.push(Number(ignorarInscricaoId));
        }

        const linha = await db.get(sql, params);
        const totalAtual = linha ? Number(linha.total) : 0;

        if (totalAtual >= LIMITE_MODALIDADES_ATLETA) {
            return `O atleta já atingiu o limite máximo de ${LIMITE_MODALIDADES_ATLETA} modalidades.`;
        }
        return null;
    } finally {
        await db.close();
    }
}

function formatarInscricao(inscricao, turnoExtra = null) {
    return {
        id: inscricao.id,
        esporte: inscricao.esporte,
        nasc: inscricao.nasc,
        id_atleta: inscricao.id_atleta,
        id_turma: inscricao.id_turma,
        id_equipe: inscricao.id_equipe,
        turno: turnoExtra || inscricao.turno || 'Manha'
    };
}

function validarDados(corpo) {
    const { esporte, nasc, id_atleta, id_turma, id_equipe, turno } = corpo;

    if (!esporte || !String(esporte).trim() || String(esporte).trim().length < 2) {
        return 'O campo esporte é obrigatório e deve ter pelo menos 2 caracteres.';
    }
    if (!nasc || !String(nasc).trim()) {
        return 'O campo data de nascimento é obrigatório.';
    }
    if (id_atleta === undefined || id_atleta === null || String(id_atleta).trim() === '' || Number.isNaN(Number(id_atleta)) || Number(id_atleta) <= 0) {
        return 'Informe um ID de atleta válido (número maior que zero).';
    }
    if (id_turma === undefined || id_turma === null || String(id_turma).trim() === '' || Number.isNaN(Number(id_turma)) || Number(id_turma) <= 0) {
        return 'Informe um ID de turma válido (número maior que zero).';
    }
    if (id_equipe === undefined || id_equipe === null || String(id_equipe).trim() === '' || Number.isNaN(Number(id_equipe)) || Number(id_equipe) <= 0) {
        return 'Informe um ID de equipe válido (número maior que zero).';
    }
    if (!['Manha', 'Tarde', 'Noite'].includes(String(turno || '').trim())) {
        return 'Selecione um turno válido (Manha, Tarde ou Noite).';
    }

    return null;
}

router.get('/', async (req, res) => {
    try {
        const inscricoes = await inscricaoDAO.buscarTodos();
        const mapaTurnos = await buscarMapaTurnos();
        res.status(200).json(
            inscricoes.map((item) => formatarInscricao(item, mapaTurnos.get(Number(item.id))))
        );
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro interno ao buscar inscrições.' });
    }
});

router.get('/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (Number.isNaN(id) || id <= 0) {
            return res.status(400).json({ erro: 'ID inválido.' });
        }

        const inscricao = await inscricaoDAO.buscarPorId(id);
        if (!inscricao) {
            return res.status(404).json({ erro: 'Inscrição não encontrada.' });
        }

        const turnoBanco = await buscarTurnoPorId(id);
        res.status(200).json(formatarInscricao(inscricao, turnoBanco));
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro interno ao buscar inscrição.' });
    }
});

router.post('/', exigirAdm, async (req, res) => {
    try {
        const mensagemErro = validarDados(req.body);
        if (mensagemErro) {
            return res.status(400).json({ erro: mensagemErro });
        }

        const { esporte, nasc, id_atleta, id_turma, id_equipe, turno } = req.body;
        const erroLimite = await verificarLimiteAtleta(Number(id_atleta));
        if (erroLimite) {
            return res.status(400).json({ erro: erroLimite });
        }

        const turnoLimpo = String(turno).trim();
        const inscricao = new Inscricao(
            null,
            String(esporte).trim(),
            String(nasc).trim(),
            Number(id_atleta),
            Number(id_turma),
            Number(id_equipe)
        );
        inscricao.turno = turnoLimpo;

        await inscricaoDAO.inscrever(inscricao);

        if (inscricao.id) {
            await salvarTurnoNoBanco(inscricao.id, turnoLimpo);
        } else {
            const db = await abrirDb();
            try {
                const ultima = await db.get('SELECT id FROM inscricao ORDER BY id DESC LIMIT 1');
                if (ultima && ultima.id) {
                    inscricao.id = ultima.id;
                    await salvarTurnoNoBanco(ultima.id, turnoLimpo);
                }
            } finally {
                await db.close();
            }
        }

        res.status(201).json({
            mensagem: 'Inscrição realizada com sucesso.',
            inscricao: formatarInscricao(inscricao, turnoLimpo)
        });
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro interno ao realizar inscrição (verifique se atleta, turma e equipe existem).' });
    }
});

router.put('/:id', exigirAdm, async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (Number.isNaN(id) || id <= 0) {
            return res.status(400).json({ erro: 'ID inválido.' });
        }

        const existente = await inscricaoDAO.buscarPorId(id);
        if (!existente) {
            return res.status(404).json({ erro: 'Inscrição não encontrada para atualizar.' });
        }

        const mensagemErro = validarDados(req.body);
        if (mensagemErro) {
            return res.status(400).json({ erro: mensagemErro });
        }

        const { esporte, nasc, id_atleta, id_turma, id_equipe, turno } = req.body;
        const erroLimite = await verificarLimiteAtleta(Number(id_atleta), id);
        if (erroLimite) {
            return res.status(400).json({ erro: erroLimite });
        }

        const turnoLimpo = String(turno).trim();
        const inscricao = new Inscricao(
            id,
            String(esporte).trim(),
            String(nasc).trim(),
            Number(id_atleta),
            Number(id_turma),
            Number(id_equipe)
        );
        inscricao.turno = turnoLimpo;

        await inscricaoDAO.atualizar(inscricao);
        await salvarTurnoNoBanco(id, turnoLimpo);

        res.status(200).json({
            mensagem: 'Inscrição atualizada com sucesso.',
            inscricao: formatarInscricao(inscricao, turnoLimpo)
        });
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro interno ao atualizar inscrição.' });
    }
});

router.delete('/:id', exigirAdm, async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (Number.isNaN(id) || id <= 0) {
            return res.status(400).json({ erro: 'ID inválido.' });
        }

        const existente = await inscricaoDAO.buscarPorId(id);
        if (!existente) {
            return res.status(404).json({ erro: 'Inscrição não encontrada para remover.' });
        }

        await inscricaoDAO.remover(id);
        res.status(200).json({ mensagem: 'Inscrição removida com sucesso.' });
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro interno ao remover inscrição.' });
    }
});

module.exports = router;