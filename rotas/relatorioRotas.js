const express = require('express');
const router = express.Router();
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const path = require('path');

const caminhoBanco = path.resolve(__dirname, '..', 'database.db');

async function abrirDb() {
    return open({
        filename: caminhoBanco,
        driver: sqlite3.Database
    });
}


router.get('/inscricoes-resumo', async (req, res) => {
    const db = await abrirDb();
    try {
        const porTurnoEsporte = await db.all(`
            SELECT
                COALESCE(turno, 'Manha') AS turno,
                esporte,
                COUNT(*) AS total_inscricoes
            FROM inscricao
            GROUP BY COALESCE(turno, 'Manha'), esporte
            ORDER BY total_inscricoes DESC, esporte ASC
        `);

        const porEquipe = await db.all(`
            SELECT
                e.id AS id_equipe,
                e.nome AS equipe,
                COUNT(i.id) AS total_inscricoes
            FROM equipe e
            LEFT JOIN inscricao i ON i.id_equipe = e.id
            GROUP BY e.id, e.nome
            ORDER BY total_inscricoes DESC, e.nome ASC
        `);

        res.status(200).json({
            porTurnoEsporte,
            porEquipe
        });
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao gerar relatório SQL.' });
    } finally {
        await db.close();
    }
});


router.get('/classificacao', async (req, res) => {
    const db = await abrirDb();
    try {
        const linhas = await db.all(`
            SELECT
                m.id AS id_modalidade,
                m.nome AS modalidade,
                e.id AS id_equipe,
                e.nome AS equipe,
                SUM(CASE WHEN p.pontosA > p.pontosB THEN 1 ELSE 0 END) AS vitorias,
                SUM(CASE WHEN p.pontosA = p.pontosB THEN 1 ELSE 0 END) AS empates,
                SUM(CASE WHEN p.pontosA < p.pontosB THEN 1 ELSE 0 END) AS derrotas,
                SUM(
                    CASE
                        WHEN p.pontosA > p.pontosB THEN 3
                        WHEN p.pontosA = p.pontosB THEN 1
                        ELSE 0
                    END
                ) AS pontos,
                SUM(p.pontosA - p.pontosB) AS saldo
            FROM partida p
            JOIN modalidade m ON m.id = p.id_modal
            LEFT JOIN partida_equipe pe ON pe.id_partida = p.id
            LEFT JOIN equipe e ON e.id = pe.id_equipe
            GROUP BY m.id, m.nome, e.id, e.nome
            ORDER BY pontos DESC, saldo DESC, vitorias DESC, m.nome ASC
        `);

        res.status(200).json(linhas);
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao gerar classificação por modalidade.' });
    } finally {
        await db.close();
    }
});

router.get('/agenda-dia', async (req, res) => {
    const db = await abrirDb();
    try {
        const filtroData = req.query.data ? String(req.query.data).trim() : '';
        let sql = `
            SELECT
                p.id,
                p.horario,
                p.local,
                p.status,
                p.pontosA,
                p.pontosB,
                m.nome AS modalidade,
                GROUP_CONCAT(e.nome, ' vs ') AS confronto
            FROM partida p
            JOIN modalidade m ON m.id = p.id_modal
            LEFT JOIN partida_equipe pe ON pe.id_partida = p.id
            LEFT JOIN equipe e ON e.id = pe.id_equipe
        `;
        const params = [];

        if (filtroData) {
            sql += ' WHERE p.horario LIKE ?';
            params.push(`${filtroData}%`);
        }

        sql += `
            GROUP BY p.id, p.horario, p.local, p.status, p.pontosA, p.pontosB, m.nome
            ORDER BY p.horario ASC, p.id ASC
        `;

        const agenda = await db.all(sql, params);
        res.status(200).json(agenda);
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao gerar agenda de jogos.' });
    } finally {
        await db.close();
    }
});

router.get('/vitorias-turma', async (req, res) => {
    const db = await abrirDb();
    try {
        const quadros = await db.all(`
            SELECT
                t.id AS id_turma,
                t.serie,
                t.classif,
                COUNT(DISTINCT p.id) AS total_vitorias
            FROM turma t
            JOIN inscricao i ON i.id_turma = t.id
            JOIN partida_equipe pe ON pe.id_equipe = i.id_equipe
            JOIN partida p ON p.id = pe.id_partida
            WHERE p.pontosA > p.pontosB
            GROUP BY t.id, t.serie, t.classif
            ORDER BY total_vitorias DESC, t.serie ASC, t.classif ASC
        `);

        res.status(200).json(quadros);
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro ao gerar quadro de vitórias por turma.' });
    } finally {
        await db.close();
    }
});

module.exports = router;