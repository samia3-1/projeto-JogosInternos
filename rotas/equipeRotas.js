const express = require('express');
const router = express.Router();

const EquipeDAO = require('../dao/EquipeDAO');
const Equipe = require('../modelo/equipeClass.js');

const equipeDAO = new EquipeDAO();

function formatarEquipe(equipe) {
    return {
        id: equipe.id,
        nome: equipe.nome,
        id_treinador: equipe.id_treinador
    };
}

router.get('/', async (req, res) => {
    try {
        const equipes = await equipeDAO.buscarTodos();
        res.status(200).json(equipes.map(formatarEquipe));
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro interno ao buscar equipes.' });
    }
});

router.get('/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (Number.isNaN(id)) {
            return res.status(400).json({ erro: 'ID inválido.' });
        }

        const equipe = await equipeDAO.buscarPorId(id);
        if (!equipe || equipe.id === undefined) {
            return res.status(404).json({ erro: 'Equipe não encontrada.' });
        }

        res.status(200).json(formatarEquipe(equipe));
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro interno ao buscar equipe.' });
    }
});

router.post('/', async (req, res) => {
    try {
        const { nome, id_treinador } = req.body;

        if (!nome || !String(nome).trim() || !id_treinador || Number.isNaN(Number(id_treinador))) {
            return res.status(400).json({ erro: 'Os campos nome e id_treinador são obrigatórios.' });
        }

        const equipe = new Equipe();
        equipe.nome = String(nome).trim();
        equipe.id_treinador = Number(id_treinador);

        await equipeDAO.inserirEquipe(equipe);
        res.status(201).json({
            mensagem: 'Equipe cadastrada com sucesso.',
            equipe: formatarEquipe(equipe)
        });
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro interno ao cadastrar equipe.' });
    }
});

router.put('/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (Number.isNaN(id)) {
            return res.status(400).json({ erro: 'ID inválido.' });
        }

        const existente = await equipeDAO.buscarPorId(id);
        if (!existente || existente.id === undefined) {
            return res.status(404).json({ erro: 'Equipe não encontrada para atualizar.' });
        }

        const { nome, id_treinador } = req.body;
        if (!nome || !String(nome).trim() || !id_treinador || Number.isNaN(Number(id_treinador))) {
            return res.status(400).json({ erro: 'Os campos nome e id_treinador são obrigatórios.' });
        }

        const equipe = new Equipe(id, String(nome).trim(), Number(id_treinador));
        await equipeDAO.atualizar(equipe);

        res.status(200).json({
            mensagem: 'Equipe atualizada com sucesso.',
            equipe: formatarEquipe(equipe)
        });
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro interno ao atualizar equipe.' });
    }
});

router.delete('/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (Number.isNaN(id)) {
            return res.status(400).json({ erro: 'ID inválido.' });
        }

        const existente = await equipeDAO.buscarPorId(id);
        if (!existente || existente.id === undefined) {
            return res.status(404).json({ erro: 'Equipe não encontrada para remover.' });
        }

        await equipeDAO.remover(id);
        res.status(200).json({ mensagem: 'Equipe removida com sucesso.' });
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro interno ao remover equipe.' });
    }
});

module.exports = router;