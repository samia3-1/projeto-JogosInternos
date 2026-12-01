const express = require('express');
const router = express.Router();
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const path = require('path');

const PartidaDAO = require('../dao/PartidaDAO');
const Partida = require('../modelo/partidaClass.js');

const partidaDAO = new PartidaDAO();
const caminhoBanco = path.resolve(__dirname, '..', 'database.db');

async function abrirDb() {
    return open({
        filename: caminhoBanco,
        driver: sqlite3.Database
    });
}

function formatarPartida(partida) {
    return {
        id: partida.id,
        id_modal: partida.id_modal,
        horario: partida.horario,
        local: partida.local,
        status: partida.status,
        pontosA: partida.pontosA,
        pontosB: partida.pontosB
    };
}

async function validarRegrasPartida(dados, ignorarPartidaId = null) {
    const { id_modal, horario, local, equipes } = dados;
    const db = await abrirDb();

    try {
        const modalidade = await db.get('SELECT id, nome, min, max FROM modalidade WHERE id = ?', [Number(id_modal)]);
        if (!modalidade) {
            return 'Modalidade informada não existe.';
        }

        const localLimpo = String(local).trim();
        const horarioLimpo = String(horario).trim();

        let sqlLocal = `
            SELECT id FROM partida
            WHERE LOWER(TRIM(local)) = LOWER(?)
              AND TRIM(horario) = ?
        `;
        const paramsLocal = [localLimpo, horarioLimpo];
        if (ignorarPartidaId) {
            sqlLocal += ' AND id != ?';
            paramsLocal.push(Number(ignorarPartidaId));
        }

        const conflitoLocal = await db.get(sqlLocal, paramsLocal);
        if (conflitoLocal) {
            return `Já existe partida agendada no local "${localLimpo}" no horário "${horarioLimpo}".`;
        }

        const listaEquipes = Array.isArray(equipes)
            ? equipes.map((idEq) => Number(idEq)).filter((idEq) => !Number.isNaN(idEq) && idEq > 0)
            : [];

        for (const idEquipe of listaEquipes) {
            const equipe = await db.get('SELECT id, nome FROM equipe WHERE id = ?', [idEquipe]);
            if (!equipe) {
                return `Equipe #${idEquipe} não encontrada.`;
            }

            const contagemAtletas = await db.get(
                `
                SELECT COUNT(DISTINCT id_atleta) AS total
                FROM inscricao
                WHERE id_equipe = ?
                  AND LOWER(TRIM(esporte)) = LOWER(TRIM(?))
                `,
                [idEquipe, modalidade.nome]
            );
            const totalAtletas = contagemAtletas ? Number(contagemAtletas.total) : 0;
            if (totalAtletas < Number(modalidade.min)) {
                return `A equipe "${equipe.nome}" possui ${totalAtletas} atleta(s) inscrito(s) em ${modalidade.nome}, mas o mínimo exigido é ${modalidade.min}.`;
            }

            let sqlEquipe = `
                SELECT p.id
                FROM partida p
                JOIN partida_equipe pe ON pe.id_partida = p.id
                WHERE pe.id_equipe = ?
                  AND TRIM(p.horario) = ?
            `;
            const paramsEquipe = [idEquipe, horarioLimpo];
            if (ignorarPartidaId) {
                sqlEquipe += ' AND p.id != ?';
                paramsEquipe.push(Number(ignorarPartidaId));
            }

            const conflitoEquipe = await db.get(sqlEquipe, paramsEquipe);
            if (conflitoEquipe) {
                return `A equipe "${equipe.nome}" já possui partida agendada no horário "${horarioLimpo}".`;
            }
        }

        return null;
    } finally {
        await db.close();
    }
}

async function vincularEquipesPartida(idPartida, equipes) {
    if (!Array.isArray(equipes) || equipes.length === 0) return;
    const db = await abrirDb();
    try {
        await db.run('DELETE FROM partida_equipe WHERE id_partida = ?', [Number(idPartida)]);
        for (const idEq of equipes) {
            const numEq = Number(idEq);
            if (!Number.isNaN(numEq) && numEq > 0) {
                await db.run(
                    'INSERT OR IGNORE INTO partida_equipe (id_partida, id_equipe) VALUES (?, ?)',
                    [Number(idPartida), numEq]
                );
            }
        }
    } finally {
        await db.close();
    }
}

router.get('/', async (req, res) => {
    try {
        const partidas = await partidaDAO.buscarTodos();
        res.status(200).json(partidas.map(formatarPartida));
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro interno ao buscar partidas.' });
    }
});

router.get('/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (Number.isNaN(id)) {
            return res.status(400).json({ erro: 'ID inválido.' });
        }

        const partida = await partidaDAO.buscarPorId(id);
        if (!partida) {
            return res.status(404).json({ erro: 'Partida não encontrada.' });
        }

        res.status(200).json(formatarPartida(partida));
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro interno ao buscar partida.' });
    }
});

router.post('/', async (req, res) => {
    try {
        const { id_modal, horario, local, status, pontosA, pontosB, equipes } = req.body;

        if (
            !id_modal || Number.isNaN(Number(id_modal)) ||
            !horario || !String(horario).trim() ||
            !local || !String(local).trim() ||
            !status || !String(status).trim()
        ) {
            return res.status(400).json({ erro: 'Os campos id_modal, horario, local e status são obrigatórios.' });
        }

        const erroRegra = await validarRegrasPartida({ id_modal, horario, local, equipes });
        if (erroRegra) {
            return res.status(400).json({ erro: erroRegra });
        }

        const partida = new Partida();
        partida.id_modal = Number(id_modal);
        partida.horario = String(horario).trim();
        partida.local = String(local).trim();
        partida.status = String(status).trim();
        partida.pontosA = pontosA !== undefined ? Number(pontosA) : 0;
        partida.pontosB = pontosB !== undefined ? Number(pontosB) : 0;

        await partidaDAO.inserirPartida(partida);

        if (!partida.id) {
            const db = await abrirDb();
            try {
                const ultima = await db.get('SELECT id FROM partida ORDER BY id DESC LIMIT 1');
                if (ultima && ultima.id) partida.id = ultima.id;
            } finally {
                await db.close();
            }
        }

        if (partida.id && Array.isArray(equipes)) {
            await vincularEquipesPartida(partida.id, equipes);
        }

        res.status(201).json({
            mensagem: 'Partida cadastrada com sucesso.',
            partida: formatarPartida(partida)
        });
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro interno ao cadastrar partida.' });
    }
});

router.put('/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (Number.isNaN(id)) {
            return res.status(400).json({ erro: 'ID inválido.' });
        }

        const existente = await partidaDAO.buscarPorId(id);
        if (!existente) {
            return res.status(404).json({ erro: 'Partida não encontrada para atualizar.' });
        }

        const { id_modal, horario, local, status, pontosA, pontosB, equipes } = req.body;
        if (
            !id_modal || Number.isNaN(Number(id_modal)) ||
            !horario || !String(horario).trim() ||
            !local || !String(local).trim() ||
            !status || !String(status).trim()
        ) {
            return res.status(400).json({ erro: 'Os campos id_modal, horario, local e status são obrigatórios.' });
        }

        const erroRegra = await validarRegrasPartida({ id_modal, horario, local, equipes }, id);
        if (erroRegra) {
            return res.status(400).json({ erro: erroRegra });
        }

        const partida = new Partida(
            id,
            Number(id_modal),
            String(horario).trim(),
            String(local).trim(),
            String(status).trim(),
            pontosA !== undefined ? Number(pontosA) : existente.pontosA,
            pontosB !== undefined ? Number(pontosB) : existente.pontosB
        );
        await partidaDAO.atualizar(partida);

        if (Array.isArray(equipes)) {
            await vincularEquipesPartida(id, equipes);
        }

        res.status(200).json({
            mensagem: 'Partida atualizada com sucesso.',
            partida: formatarPartida(partida)
        });
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro interno ao atualizar partida.' });
    }
});

router.delete('/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (Number.isNaN(id)) {
            return res.status(400).json({ erro: 'ID inválido.' });
        }

        const existente = await partidaDAO.buscarPorId(id);
        if (!existente) {
            return res.status(404).json({ erro: 'Partida não encontrada para remover.' });
        }

        await partidaDAO.remover(id);
        res.status(200).json({ mensagem: 'Partida removida com sucesso.' });
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro interno ao remover partida.' });
    }
});

module.exports = router;