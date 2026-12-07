const express = require('express');
const router = express.Router();
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const path = require('path');

const InscricaoDAO = require('../dao/InscricaoDAO');
const Inscricao = require('../modelo/inscricaoClass.js');

const inscricaoDAO = new InscricaoDAO();
const caminhoBanco = path.resolve(__dirname, '..', 'database.db');
const LIMITE_MODALIDADES_ATLETA = Number(process.env.LIMITE_MODALIDADES_ATLETA || 3);
const LIMITE_EQUIPE_PADRAO = Number(process.env.LIMITE_EQUIPE_PADRAO || 12);

async function abrirDb() {
    return open({
        filename: caminhoBanco,
        driver: sqlite3.Database
    });
}

async function garantirEstruturaInscricao(db) {
    const cols = await db.all('PRAGMA table_info(inscricao)');
    if (!cols.length) return;

    const temTipo = cols.some((c) => c.name === 'tipo_inscricao');
    if (!temTipo) {
        await db.exec("ALTER TABLE inscricao ADD COLUMN tipo_inscricao TEXT DEFAULT 'coletiva'");
    }

    const colEquipe = cols.find((c) => c.name === 'id_equipe');
    if (colEquipe && Number(colEquipe.notnull) === 1) {
        await db.exec('PRAGMA foreign_keys = OFF');
        await db.exec('BEGIN TRANSACTION');
        try {
            const colsAtualizadas = await db.all('PRAGMA table_info(inscricao)');
            const temTurno = colsAtualizadas.some((c) => c.name === 'turno');
            const selectTurno = temTurno ? "COALESCE(turno, 'Manha')" : "'Manha'";

            await db.exec(`
                CREATE TABLE inscricao_nova (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    esporte TEXT NOT NULL,
                    nasc TEXT NOT NULL,
                    id_atleta INTEGER NOT NULL,
                    id_turma INTEGER NOT NULL,
                    id_equipe INTEGER,
                    turno TEXT DEFAULT 'Manha',
                    tipo_inscricao TEXT DEFAULT 'coletiva'
                )
            `);

            await db.exec(`
                INSERT INTO inscricao_nova (id, esporte, nasc, id_atleta, id_turma, id_equipe, turno, tipo_inscricao)
                SELECT
                    id,
                    esporte,
                    nasc,
                    id_atleta,
                    id_turma,
                    id_equipe,
                    ${selectTurno},
                    COALESCE(tipo_inscricao, 'coletiva')
                FROM inscricao
            `);

            await db.exec('DROP TABLE inscricao');
            await db.exec('ALTER TABLE inscricao_nova RENAME TO inscricao');
            await db.exec('COMMIT');
        } catch (erro) {
            await db.exec('ROLLBACK');
            throw erro;
        } finally {
            await db.exec('PRAGMA foreign_keys = ON');
        }
    }
}

function obterSessao(req) {
    const logado = req.cookies?.logado === '1';
    const perfil = req.cookies?.perfil === 'adm' ? 'adm' : 'usuario';
    const idUsuario = Number(req.cookies?.id_usuario);
    return {
        logado,
        ehAdm: logado && perfil === 'adm',
        idUsuario: !Number.isNaN(idUsuario) && idUsuario > 0 ? idUsuario : null
    };
}

async function garantirAtleta(db, idUsuario) {
    await db.run('INSERT OR IGNORE INTO atleta (id_usuario) VALUES (?)', [Number(idUsuario)]);
}

async function buscarMapaExtras() {
    const db = await abrirDb();
    try {
        await garantirEstruturaInscricao(db);
        const linhas = await db.all('SELECT id, turno, tipo_inscricao FROM inscricao');
        const mapa = new Map();
        for (const linha of linhas) {
            mapa.set(Number(linha.id), {
                turno: linha.turno || 'Manha',
                tipo_inscricao: linha.tipo_inscricao || 'coletiva'
            });
        }
        return mapa;
    } finally {
        await db.close();
    }
}

async function buscarExtrasPorId(id) {
    const db = await abrirDb();
    try {
        await garantirEstruturaInscricao(db);
        const linha = await db.get('SELECT turno, tipo_inscricao FROM inscricao WHERE id = ?', [Number(id)]);
        return {
            turno: (linha && linha.turno) ? linha.turno : 'Manha',
            tipo_inscricao: (linha && linha.tipo_inscricao) ? linha.tipo_inscricao : 'coletiva'
        };
    } finally {
        await db.close();
    }
}

async function salvarExtrasNoBanco(id, turno, tipoInscricao) {
    const turnoLimpo = String(turno || 'Manha').trim();
    const tipoLimpo = tipoInscricao === 'individual' ? 'individual' : 'coletiva';
    const db = await abrirDb();
    try {
        await garantirEstruturaInscricao(db);
        await db.run(
            'UPDATE inscricao SET turno = ?, tipo_inscricao = ? WHERE id = ?',
            [turnoLimpo, tipoLimpo, Number(id)]
        );
    } finally {
        await db.close();
    }
}

async function verificarLimiteAtleta(db, idAtleta, ignorarInscricaoId = null) {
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
}

async function verificarModalidadeEquipe(db, idEquipe, esporteInscricao) {
    const cols = await db.all('PRAGMA table_info(equipe)');
    const temModalidade = cols.some((c) => c.name === 'modalidade');
    if (!temModalidade) return null;

    const equipe = await db.get('SELECT id, nome, modalidade FROM equipe WHERE id = ?', [Number(idEquipe)]);
    if (!equipe) {
        return 'Equipe informada não encontrada.';
    }

    if (equipe.modalidade && String(equipe.modalidade).trim() !== '') {
        const modEquipe = String(equipe.modalidade).trim().toLowerCase();
        const modInsc = String(esporteInscricao || '').trim().toLowerCase();
        if (modEquipe !== modInsc) {
            return `A equipe "${equipe.nome}" é exclusiva da modalidade "${equipe.modalidade}".`;
        }
    }

    return null;
}

async function verificarTurmaEquipe(db, idEquipe, idTurmaInscricao) {
    const cols = await db.all('PRAGMA table_info(equipe)');
    const temTurma = cols.some((c) => c.name === 'id_turma');

    if (!temTurma) {
        return null;
    }

    const equipe = await db.get('SELECT id, nome, id_turma FROM equipe WHERE id = ?', [Number(idEquipe)]);
    if (!equipe) {
        return 'Equipe informada não encontrada.';
    }

    if (equipe.id_turma !== null && equipe.id_turma !== undefined && Number(equipe.id_turma) > 0) {
        if (Number(equipe.id_turma) !== Number(idTurmaInscricao)) {
            return `A equipe "${equipe.nome}" pertence à turma #${equipe.id_turma} e só aceita participantes dessa turma.`;
        }
    }

    return null;
}

async function verificarVagaEquipe(db, idEquipe, ignorarInscricaoId = null) {
    const cols = await db.all('PRAGMA table_info(equipe)');
    const temLimite = cols.some((c) => c.name === 'limite_max');

    const equipe = temLimite
        ? await db.get('SELECT id, nome, limite_max FROM equipe WHERE id = ?', [Number(idEquipe)])
        : await db.get('SELECT id, nome FROM equipe WHERE id = ?', [Number(idEquipe)]);

    if (!equipe) {
        return 'Equipe informada não encontrada.';
    }

    const limiteMax = temLimite && equipe.limite_max ? Number(equipe.limite_max) : LIMITE_EQUIPE_PADRAO;

    let sql = 'SELECT COUNT(*) AS total FROM inscricao WHERE id_equipe = ?';
    const params = [Number(idEquipe)];

    if (ignorarInscricaoId) {
        sql += ' AND id != ?';
        params.push(Number(ignorarInscricaoId));
    }

    const contagem = await db.get(sql, params);
    const ocupadas = contagem ? Number(contagem.total) : 0;

    if (ocupadas >= limiteMax) {
        return `A equipe "${equipe.nome}" já atingiu o limite máximo de ${limiteMax} vagas.`;
    }

    return null;
}

function formatarInscricao(inscricao, extras = null) {
    const tipo = extras?.tipo_inscricao || inscricao.tipo_inscricao || 'coletiva';
    return {
        id: inscricao.id,
        esporte: inscricao.esporte,
        nasc: inscricao.nasc,
        id_atleta: inscricao.id_atleta,
        id_turma: inscricao.id_turma,
        id_equipe: tipo === 'individual' ? null : inscricao.id_equipe,
        turno: extras?.turno || inscricao.turno || 'Manha',
        tipo_inscricao: tipo
    };
}

function validarDados(corpo, exigirIdAtletaNoCorpo = true) {
    const { esporte, nasc, id_atleta, id_turma, id_equipe, turno, tipo_inscricao } = corpo;
    const tipo = tipo_inscricao === 'individual' ? 'individual' : 'coletiva';

    if (!esporte || !String(esporte).trim() || String(esporte).trim().length < 2) {
        return 'O campo esporte é obrigatório e deve ter pelo menos 2 caracteres.';
    }
    if (!nasc || !String(nasc).trim()) {
        return 'O campo data de nascimento é obrigatório.';
    }
    if (exigirIdAtletaNoCorpo) {
        if (
            id_atleta === undefined ||
            id_atleta === null ||
            String(id_atleta).trim() === '' ||
            Number.isNaN(Number(id_atleta)) ||
            Number(id_atleta) <= 0
        ) {
            return 'Informe um ID de atleta válido (número maior que zero).';
        }
    }
    if (
        id_turma === undefined ||
        id_turma === null ||
        String(id_turma).trim() === '' ||
        Number.isNaN(Number(id_turma)) ||
        Number(id_turma) <= 0
    ) {
        return 'Informe um ID de turma válido (número maior que zero).';
    }
    if (tipo === 'coletiva') {
        if (
            id_equipe === undefined ||
            id_equipe === null ||
            String(id_equipe).trim() === '' ||
            Number.isNaN(Number(id_equipe)) ||
            Number(id_equipe) <= 0
        ) {
            return 'Para inscrição coletiva, selecione ou informe uma equipe válida.';
        }
    }
    if (!['Manha', 'Tarde', 'Noite'].includes(String(turno || '').trim())) {
        return 'Selecione um turno válido (Manha, Tarde ou Noite).';
    }

    return null;
}

router.get('/', async (req, res) => {
    try {
        const dbInit = await abrirDb();
        try {
            await garantirEstruturaInscricao(dbInit);
        } finally {
            await dbInit.close();
        }

        const inscricoes = await inscricaoDAO.buscarTodos();
        const mapaExtras = await buscarMapaExtras();
        res.status(200).json(
            inscricoes.map((item) => formatarInscricao(item, mapaExtras.get(Number(item.id))))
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

        const extras = await buscarExtrasPorId(id);
        res.status(200).json(formatarInscricao(inscricao, extras));
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro interno ao buscar inscrição.' });
    }
});

router.post('/', async (req, res) => {
    const sessao = obterSessao(req);
    if (!sessao.logado || !sessao.idUsuario) {
        return res.status(401).json({ erro: 'Usuário não autenticado.' });
    }

    try {
        const tipoLimpo = req.body.tipo_inscricao === 'individual' ? 'individual' : 'coletiva';
        const idAtletaDefinido = sessao.ehAdm && req.body.id_atleta
            ? Number(req.body.id_atleta)
            : sessao.idUsuario;

        const mensagemErro = validarDados(
            { ...req.body, id_atleta: idAtletaDefinido, tipo_inscricao: tipoLimpo },
            true
        );
        if (mensagemErro) {
            return res.status(400).json({ erro: mensagemErro });
        }

        const { esporte, nasc, id_turma, id_equipe, turno } = req.body;
        const equipeDefinida = tipoLimpo === 'individual' ? null : Number(id_equipe);
        const db = await abrirDb();

        try {
            await garantirEstruturaInscricao(db);

            const usuarioExiste = await db.get('SELECT id FROM usuario WHERE id = ?', [idAtletaDefinido]);
            if (!usuarioExiste) {
                return res.status(404).json({ erro: 'Usuário/atleta não encontrado.' });
            }

            const erroLimite = await verificarLimiteAtleta(db, idAtletaDefinido);
            if (erroLimite) {
                return res.status(400).json({ erro: erroLimite });
            }

            if (tipoLimpo === 'coletiva') {
                const erroModalidade = await verificarModalidadeEquipe(db, equipeDefinida, String(esporte).trim());
                if (erroModalidade) {
                    return res.status(400).json({ erro: erroModalidade });
                }

                const erroTurma = await verificarTurmaEquipe(db, equipeDefinida, Number(id_turma));
                if (erroTurma) {
                    return res.status(400).json({ erro: erroTurma });
                }

                const erroVaga = await verificarVagaEquipe(db, equipeDefinida);
                if (erroVaga) {
                    return res.status(400).json({ erro: erroVaga });
                }
            }

            await garantirAtleta(db, idAtletaDefinido);
        } finally {
            await db.close();
        }

        const turnoLimpo = String(turno).trim();
        const inscricao = new Inscricao(
            null,
            String(esporte).trim(),
            String(nasc).trim(),
            idAtletaDefinido,
            Number(id_turma),
            equipeDefinida
        );
        inscricao.turno = turnoLimpo;
        inscricao.tipo_inscricao = tipoLimpo;

        await inscricaoDAO.inscrever(inscricao);

        if (inscricao.id) {
            await salvarExtrasNoBanco(inscricao.id, turnoLimpo, tipoLimpo);
        } else {
            const dbPos = await abrirDb();
            try {
                const ultima = await dbPos.get('SELECT id FROM inscricao ORDER BY id DESC LIMIT 1');
                if (ultima && ultima.id) {
                    inscricao.id = ultima.id;
                    await salvarExtrasNoBanco(ultima.id, turnoLimpo, tipoLimpo);
                }
            } finally {
                await dbPos.close();
            }
        }

        res.status(201).json({
            mensagem: tipoLimpo === 'individual'
                ? 'Inscrição individual realizada com sucesso.'
                : 'Inscrição coletiva realizada com sucesso.',
            inscricao: formatarInscricao(inscricao, { turno: turnoLimpo, tipo_inscricao: tipoLimpo })
        });
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro interno ao realizar inscrição (verifique se a turma existe).' });
    }
});

router.put('/:id', async (req, res) => {
    const sessao = obterSessao(req);
    if (!sessao.logado || !sessao.idUsuario) {
        return res.status(401).json({ erro: 'Usuário não autenticado.' });
    }

    try {
        const id = Number(req.params.id);
        if (Number.isNaN(id) || id <= 0) {
            return res.status(400).json({ erro: 'ID inválido.' });
        }

        const existente = await inscricaoDAO.buscarPorId(id);
        if (!existente) {
            return res.status(404).json({ erro: 'Inscrição não encontrada para atualizar.' });
        }

        const ehDono = Number(existente.id_atleta) === Number(sessao.idUsuario);
        if (!sessao.ehAdm && !ehDono) {
            return res.status(403).json({ erro: 'Você só pode alterar a sua própria inscrição.' });
        }

        const tipoLimpo = req.body.tipo_inscricao === 'individual' ? 'individual' : 'coletiva';
        const idAtletaDefinido = sessao.ehAdm && req.body.id_atleta
            ? Number(req.body.id_atleta)
            : Number(existente.id_atleta);

        const mensagemErro = validarDados(
            { ...req.body, id_atleta: idAtletaDefinido, tipo_inscricao: tipoLimpo },
            true
        );
        if (mensagemErro) {
            return res.status(400).json({ erro: mensagemErro });
        }

        const { esporte, nasc, id_turma, id_equipe, turno } = req.body;
        const equipeDefinida = tipoLimpo === 'individual' ? null : Number(id_equipe);
        const db = await abrirDb();

        try {
            await garantirEstruturaInscricao(db);

            const erroLimite = await verificarLimiteAtleta(db, idAtletaDefinido, id);
            if (erroLimite) {
                return res.status(400).json({ erro: erroLimite });
            }

            if (tipoLimpo === 'coletiva') {
                const erroModalidade = await verificarModalidadeEquipe(db, equipeDefinida, String(esporte).trim());
                if (erroModalidade) {
                    return res.status(400).json({ erro: erroModalidade });
                }

                const erroTurma = await verificarTurmaEquipe(db, equipeDefinida, Number(id_turma));
                if (erroTurma) {
                    return res.status(400).json({ erro: erroTurma });
                }

                const erroVaga = await verificarVagaEquipe(db, equipeDefinida, id);
                if (erroVaga) {
                    return res.status(400).json({ erro: erroVaga });
                }
            }

            await garantirAtleta(db, idAtletaDefinido);
        } finally {
            await db.close();
        }

        const turnoLimpo = String(turno).trim();
        const inscricao = new Inscricao(
            id,
            String(esporte).trim(),
            String(nasc).trim(),
            idAtletaDefinido,
            Number(id_turma),
            equipeDefinida
        );
        inscricao.turno = turnoLimpo;
        inscricao.tipo_inscricao = tipoLimpo;

        await inscricaoDAO.atualizar(inscricao);
        await salvarExtrasNoBanco(id, turnoLimpo, tipoLimpo);

        res.status(200).json({
            mensagem: 'Inscrição atualizada com sucesso.',
            inscricao: formatarInscricao(inscricao, { turno: turnoLimpo, tipo_inscricao: tipoLimpo })
        });
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro interno ao atualizar inscrição.' });
    }
});

router.delete('/:id', async (req, res) => {
    const sessao = obterSessao(req);
    if (!sessao.logado || !sessao.idUsuario) {
        return res.status(401).json({ erro: 'Usuário não autenticado.' });
    }

    try {
        const id = Number(req.params.id);
        if (Number.isNaN(id) || id <= 0) {
            return res.status(400).json({ erro: 'ID inválido.' });
        }

        const existente = await inscricaoDAO.buscarPorId(id);
        if (!existente) {
            return res.status(404).json({ erro: 'Inscrição não encontrada para remover.' });
        }

        const ehDono = Number(existente.id_atleta) === Number(sessao.idUsuario);
        if (!sessao.ehAdm && !ehDono) {
            return res.status(403).json({ erro: 'Você só pode cancelar ou sair da sua própria inscrição.' });
        }

        await inscricaoDAO.remover(id);

        const dbPos = await abrirDb();
        try {
            const restante = await dbPos.get(
                'SELECT COUNT(*) AS total FROM inscricao WHERE id_atleta = ?',
                [Number(existente.id_atleta)]
            );
            if (!restante || Number(restante.total) === 0) {
                await dbPos.run('DELETE FROM atleta WHERE id_usuario = ?', [Number(existente.id_atleta)]);
            }
        } finally {
            await dbPos.close();
        }

        res.status(200).json({ mensagem: 'Inscrição removida com sucesso.' });
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro interno ao remover inscrição.' });
    }
});

module.exports = router;