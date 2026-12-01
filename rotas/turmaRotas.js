const express = require('express');
const router = express.Router();
const TurmaDAO = require('../dao/TurmaDAO');
const Turma = require('../modelo/turmaClass.js');

const dao = new TurmaDAO();

router.get('/', async (req, res) => {
    try {
        const lista = await dao.buscarTodos();
        res.json(lista.map(t => ({ id: t.id, serie: t.serie, classif: t.classif })));
    } catch (err) {
        res.status(500).json({ erro: err.message });
    }
});

router.post('/', async (req, res) => {
    try {
        const { serie, classif } = req.body;
        if (!serie || !classif) {
            return res.status(400).json({ erro: 'Preencha série e classificação.' });
        }

        const turma = new Turma(null, serie.trim(), classif.trim());
        await dao.inserirTurma(turma);
        res.status(201).json({ mensagem: 'Turma cadastrada.' });
    } catch (err) {
        res.status(500).json({ erro: err.message });
    }
});

router.put('/:id', async (req, res) => {
    try {
        const { serie, classif } = req.body;
        if (!serie || !classif) {
            return res.status(400).json({ erro: 'Preencha série e classificação.' });
        }

        const turma = new Turma(Number(req.params.id), serie.trim(), classif.trim());
        await dao.atualizar(turma);
        res.json({ mensagem: 'Turma atualizada.' });
    } catch (err) {
        res.status(500).json({ erro: err.message });
    }
});

router.delete('/:id', async (req, res) => {
    try {
        await dao.remover(req.params.id);
        res.json({ mensagem: 'Turma removida.' });
    } catch (err) {
        res.status(500).json({ erro: err.message });
    }
});

module.exports = router;